// The proof's route hook, the same as the original's (examples/xappy-maui/original/original.patch) with the port's scheme. Opens one screen from a launch link
// xappymaui://<section>[/<page>][?query]: <section> picks the flyout item as a tap in the flyout does, <page> is pushed with
// the same Shell.Current.GoToAsync call and query the app's own buttons use. Without a link nothing changes.
using System;
using System.Threading.Tasks;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;

namespace Xappy
{
    static class RwaRoute
    {
        static readonly string[] Sections = { "working-file", "latest-news", "controls", "scenarios", "resources", "about" };

        public static void Open(Android.Net.Uri link)
        {
            if (link == null || link.Scheme != "xappymaui") return;
            var section = link.Host ?? "";
            var page = (link.Path ?? "").Trim('/');
            var query = link.EncodedQuery;
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                var shell = Shell.Current;
                for (var i = 0; shell == null && i < 50; i++) { await Task.Delay(100); shell = Shell.Current; }
                if (shell == null) return;
                var index = Array.IndexOf(Sections, section);
                if (index < 0 && section != "about-contributors") return;
                if (section == "about-contributors")
                {
                    shell.CurrentItem = shell.Items[5];
                    shell.CurrentItem.CurrentItem.CurrentItem = shell.CurrentItem.CurrentItem.Items[1];
                }
                else if (index > 0) shell.CurrentItem = shell.Items[index];
                if (page.Length > 0)
                    await shell.GoToAsync(string.IsNullOrEmpty(query) ? page : $"{page}?{Uri.UnescapeDataString(query)}");
            });
        }
    }
}
