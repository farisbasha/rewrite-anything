using System;
using System.Collections;
using System.Collections.Generic;
using System.Runtime.InteropServices;

namespace HomeCinema
{
    // Not an application behaviour: the port's process under the rig's frozen clock (libfaketime, LD_PRELOAD, env FAKETIME
    // with DONT_FAKE_MONOTONIC=1). libfaketime 0.9.10 (src/libfaketime.c, needs_forced_monotonic_fix, lines 3573-3623) turns
    // its "forced monotonic fix" for pthread_cond_timedwait on by default when glibc is 2.30 or newer (the runtime image has
    // glibc 2.39). Under that setting every timed wait of the .NET runtime returned at once (a 200 ms ManualResetEventSlim
    // wait took 0 ms; with FAKETIME_FORCE_MONOTONIC_FIX=0 it took 200 ms, the clock still frozen), so SqlClient's reads
    // failed with "Execution Timeout Expired". The variable is libfaketime's own switch (libfaketime.c line 3585: "0"
    // disables the fix). The process re-executes itself once with it, before any other work; DateTime stays frozen.
    internal static class FrozenClockHost
    {
        const string Switch = "FAKETIME_FORCE_MONOTONIC_FIX";

        [DllImport("libc", SetLastError = true)]
        static extern int execve(string path, string[] argv, string[] envp);

        public static void ReexecIfNeeded(string[] args)
        {
            string preload = Environment.GetEnvironmentVariable("LD_PRELOAD");
            if (string.IsNullOrEmpty(preload) || !preload.Contains("faketime")) return;
            if (Environment.GetEnvironmentVariable(Switch) != null) return;

            string host = Environment.ProcessPath; // the dotnet host
            string app = typeof(FrozenClockHost).Assembly.Location;
            var argv = new List<string> { host, app };
            argv.AddRange(args);
            argv.Add(null);
            var envp = new List<string>();
            foreach (DictionaryEntry e in Environment.GetEnvironmentVariables()) envp.Add(e.Key + "=" + e.Value);
            envp.Add(Switch + "=0");
            envp.Add(null);
            execve(host, argv.ToArray(), envp.ToArray());
            // execve returns only on failure: carry on in this process
            Console.Error.WriteLine("FrozenClockHost: execve failed, errno " + Marshal.GetLastPInvokeError());
        }
    }
}
