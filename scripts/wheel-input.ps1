# Real mouse input for scripts/measure-wheel.mjs: the wheel and the pointer as
# Windows delivers them from a mouse (SendInput of user32), not events made
# inside the browser. It reads commands from standard input, one per line:
#
#   move <x> <y>             puts the pointer at a place of the screen, in
#                            physical pixels
#   plan <t>:<n>,<t>:<n>...  turns the wheel: at <t> milliseconds from the
#                            start of the plan, <n> notches (negative: towards
#                            the user, the page goes down); answers "done"
#   front                    brings the window of Google Chrome to the front,
#                            as a person has it (not "always on top"); answers
#                            "done <title>" or "none"
#   under <x> <y>            answers with the title of the window at a place
#                            of the screen
#   minimize <process>       minimizes the windows of a program (a terminal
#                            that repaints while the measurement runs takes
#                            frames from the browser); answers "done <n>"
#   restore                  brings the minimized windows back
#   quit
#
# Each notch is one event of 120 units, as a wheel with notches sends it.
# The times are kept with a stopwatch: sleep for most of the wait, then spin
# for the last two milliseconds.

$ErrorActionPreference = "Stop"

Add-Type -TypeDefinition @"
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class WheelInput
{
    [StructLayout(LayoutKind.Sequential)]
    struct MOUSEINPUT
    {
        public int dx;
        public int dy;
        public int mouseData;
        public uint dwFlags;
        public uint time;
        public IntPtr dwExtraInfo;
    }

    [StructLayout(LayoutKind.Sequential)]
    struct INPUT
    {
        public uint type;
        public MOUSEINPUT mi;
    }

    const uint INPUT_MOUSE = 0;
    const uint MOUSEEVENTF_WHEEL = 0x0800;
    const int WHEEL_DELTA = 120;

    [DllImport("user32.dll", SetLastError = true)]
    static extern uint SendInput(uint count, INPUT[] inputs, int size);

    [DllImport("user32.dll")]
    static extern bool SetCursorPos(int x, int y);

    [DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    [StructLayout(LayoutKind.Sequential)]
    struct POINT
    {
        public int x;
        public int y;
    }

    delegate bool EnumProc(IntPtr window, IntPtr data);

    [DllImport("user32.dll")]
    static extern bool EnumWindows(EnumProc each, IntPtr data);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    static extern int GetWindowText(IntPtr window, StringBuilder text, int size);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    static extern int GetClassName(IntPtr window, StringBuilder text, int size);

    [DllImport("user32.dll")]
    static extern bool IsWindowVisible(IntPtr window);

    [DllImport("user32.dll")]
    static extern bool SetForegroundWindow(IntPtr window);

    [DllImport("user32.dll")]
    static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int width, int height, uint flags);

    [DllImport("user32.dll")]
    static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);

    [DllImport("user32.dll")]
    static extern IntPtr WindowFromPoint(POINT point);

    [DllImport("user32.dll")]
    static extern IntPtr GetAncestor(IntPtr window, uint which);

    static string TitleOf(IntPtr window)
    {
        StringBuilder text = new StringBuilder(512);
        GetWindowText(window, text, text.Capacity);
        return text.ToString();
    }

    // The window of Google Chrome in front of every other window. It goes
    // above them for a moment and is let down again at once: a window that
    // stays "always on top" is not what a person has.
    public static string Front()
    {
        IntPtr found = IntPtr.Zero;
        EnumWindows(delegate (IntPtr window, IntPtr data)
        {
            if (!IsWindowVisible(window)) return true;
            StringBuilder name = new StringBuilder(128);
            GetClassName(window, name, name.Capacity);
            if (name.ToString() != "Chrome_WidgetWin_1") return true;
            if (!TitleOf(window).EndsWith("Google Chrome")) return true;
            found = window;
            return false;
        }, IntPtr.Zero);
        if (found == IntPtr.Zero) return "none";
        // HWND_TOPMOST, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW
        SetWindowPos(found, new IntPtr(-1), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0040);
        // A press of Alt lets a background process bring a window forward.
        keybd_event(0x12, 0, 0, UIntPtr.Zero);
        keybd_event(0x12, 0, 0x0002, UIntPtr.Zero);
        SetForegroundWindow(found);
        // HWND_NOTOPMOST
        SetWindowPos(found, new IntPtr(-2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0040);
        return "done " + TitleOf(found);
    }

    [DllImport("user32.dll")]
    static extern bool ShowWindow(IntPtr window, int command);

    static System.Collections.Generic.List<IntPtr> minimized = new System.Collections.Generic.List<IntPtr>();

    public static int Minimize(string name)
    {
        int count = 0;
        foreach (Process process in Process.GetProcessesByName(name))
        {
            IntPtr window = process.MainWindowHandle;
            if (window == IntPtr.Zero) continue;
            // SW_MINIMIZE
            ShowWindow(window, 6);
            minimized.Add(window);
            count++;
        }
        return count;
    }

    public static void Restore()
    {
        // SW_SHOWNOACTIVATE would not undo a minimize; SW_RESTORE does.
        foreach (IntPtr window in minimized) ShowWindow(window, 9);
        minimized.Clear();
    }

    public static string Under(int x, int y)
    {
        POINT point;
        point.x = x;
        point.y = y;
        IntPtr window = WindowFromPoint(point);
        if (window == IntPtr.Zero) return "nothing";
        // GA_ROOT
        return "window " + TitleOf(GetAncestor(window, 2));
    }

    public static void Aware()
    {
        SetProcessDPIAware();
    }

    public static void Move(int x, int y)
    {
        SetCursorPos(x, y);
    }

    static void Notch(int direction)
    {
        INPUT[] inputs = new INPUT[1];
        inputs[0].type = INPUT_MOUSE;
        inputs[0].mi.dwFlags = MOUSEEVENTF_WHEEL;
        inputs[0].mi.mouseData = direction * WHEEL_DELTA;
        if (SendInput(1, inputs, Marshal.SizeOf(typeof(INPUT))) != 1)
        {
            throw new InvalidOperationException("SendInput sent nothing: " + Marshal.GetLastWin32Error());
        }
    }

    // times in milliseconds from the start, notches with their sign.
    public static void Plan(int[] times, int[] notches)
    {
        Stopwatch watch = Stopwatch.StartNew();
        for (int i = 0; i < times.Length; i++)
        {
            long wait = times[i] - watch.ElapsedMilliseconds;
            if (wait > 3) Thread.Sleep((int)(wait - 2));
            while (watch.ElapsedMilliseconds < times[i]) Thread.SpinWait(50);
            int direction = notches[i] < 0 ? -1 : 1;
            for (int n = 0; n < Math.Abs(notches[i]); n++) Notch(direction);
        }
    }
}
"@

[WheelInput]::Aware()
[Console]::Out.WriteLine("ready")
[Console]::Out.Flush()

while ($true) {
    $line = [Console]::In.ReadLine()
    if ($null -eq $line) { break }
    $words = $line.Trim().Split(" ")
    switch ($words[0]) {
        "move" {
            [WheelInput]::Move([int]$words[1], [int]$words[2])
            [Console]::Out.WriteLine("done")
        }
        "plan" {
            $times = New-Object System.Collections.Generic.List[int]
            $notches = New-Object System.Collections.Generic.List[int]
            foreach ($step in $words[1].Split(",")) {
                $pair = $step.Split(":")
                $times.Add([int]$pair[0])
                $notches.Add([int]$pair[1])
            }
            [WheelInput]::Plan($times.ToArray(), $notches.ToArray())
            [Console]::Out.WriteLine("done")
        }
        "front" { [Console]::Out.WriteLine([WheelInput]::Front()) }
        "under" { [Console]::Out.WriteLine([WheelInput]::Under([int]$words[1], [int]$words[2])) }
        "minimize" { [Console]::Out.WriteLine("done " + [WheelInput]::Minimize($words[1])) }
        "restore" { [WheelInput]::Restore(); [Console]::Out.WriteLine("done") }
        "quit" { [WheelInput]::Restore(); exit 0 }
        default { [Console]::Out.WriteLine("unknown") }
    }
    [Console]::Out.Flush()
}
