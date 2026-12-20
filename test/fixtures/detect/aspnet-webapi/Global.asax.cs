using System.Web;
using System.Web.Http;

namespace Products.Web
{
    public class Global : HttpApplication
    {
        void Application_Start(object sender, System.EventArgs e)
        {
            GlobalConfiguration.Configure(WebApiConfig.Register);
        }
    }
}
