using System.Web.Http;

namespace Products.Web.Controllers
{
    [RoutePrefix("api/products")]
    public class ProductsController : ApiController
    {
        [Route("{id:int}")]
        public IHttpActionResult Get(int id)
        {
            return Ok(new { id });
        }
    }
}
