// Vendored from Xamanimation (https://github.com/jsuarezruiz/Xamanimation, MIT, see LICENSE in this folder), the
// animation library the original uses (version 1.3.0 has no .NET MAUI build). Changed only for the MAUI namespaces.
namespace Xamanimation
{
    using System;
    using System.Threading.Tasks;

    public static class TaskExtensions
    {
        public static async void FireAndForget(this Task task, Action<Exception> onException = null)
        {
            try
            {
                await task;
            }
            catch (Exception ex)
            {
                onException?.Invoke(ex);
            }
        }
    }
}