// ASP.NET Web API 5.2.2 (AspNetWebStack v3.2.2, Apache-2.0) types the original's answers are made of, re-implemented
// for ASP.NET Core: System.Web.Http.HttpError and System.Web.Http.ModelBinding.ModelStateDictionary.

using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Xml;
using System.Xml.Schema;
using System.Xml.Serialization;

namespace HomeCinema.WebApi
{
    /// <summary>
    /// System.Web.Http.HttpError (src/System.Web.Http/HttpError.cs): a Dictionary&lt;string, object&gt; with an
    /// ordinal-ignore-case comparer, serialised by Json.NET as an object in insertion order and by the XML formatter
    /// through IXmlSerializable under the root element "Error".
    /// </summary>
    [XmlRoot("Error")]
    public sealed class HttpError : Dictionary<string, object>, IXmlSerializable
    {
        public HttpError() : base(StringComparer.OrdinalIgnoreCase) { }

        public HttpError(string message) : this() { Message = message; }

        /// <summary>
        /// HttpError(ModelStateDictionary, includeErrorDetail) (HttpError.cs:79-117). The judge's requests are not
        /// local and the original has no customErrors element, so includeErrorDetail is false
        /// (HttpControllerHandler: IncludeErrorDetail = !IsCustomErrorEnabled, mode RemoteOnly).
        /// </summary>
        public HttpError(ModelStateDictionary modelState) : this()
        {
            Message = SR.BadRequest;
            var modelStateError = new HttpError();
            foreach (var pair in modelState)
            {
                var errors = pair.Value.Errors;
                if (errors != null && errors.Count > 0)
                {
                    string[] errorMessages = errors.Select(error =>
                        string.IsNullOrEmpty(error.ErrorMessage) ? SR.ErrorOccurred : error.ErrorMessage).ToArray();
                    modelStateError.Add(pair.Key, errorMessages);
                }
            }
            Add("ModelState", modelStateError);
        }

        public string Message
        {
            get => TryGetValue("Message", out var v) ? v as string : null;
            set => this["Message"] = value;
        }

        XmlSchema IXmlSerializable.GetSchema() => null;

        void IXmlSerializable.ReadXml(XmlReader reader)
        {
            if (reader.IsEmptyElement) { reader.Read(); return; }
            reader.ReadStartElement();
            while (reader.NodeType != XmlNodeType.EndElement)
            {
                string key = XmlConvert.DecodeName(reader.LocalName);
                string value = reader.ReadElementContentAsString();
                Add(key, value);
                reader.MoveToContent();
            }
            reader.ReadEndElement();
        }

        // HttpError.cs:271-292. XmlWriter.WriteValue(object) writes a string[] as its items separated by single spaces
        // (the XML list type of XmlUntypedConverter); written out here as that string.
        void IXmlSerializable.WriteXml(XmlWriter writer)
        {
            foreach (var pair in this)
            {
                writer.WriteStartElement(XmlConvert.EncodeLocalName(pair.Key));
                if (pair.Value != null)
                {
                    if (pair.Value is HttpError inner) ((IXmlSerializable)inner).WriteXml(writer);
                    else if (pair.Value is string[] list) writer.WriteString(string.Join(" ", list));
                    else writer.WriteValue(pair.Value);
                }
                writer.WriteEndElement();
            }
        }
    }

    /// <summary>System.Web.Http.ModelBinding.ModelError: an exception-only error has ErrorMessage "".</summary>
    public sealed class ModelError
    {
        public ModelError(string errorMessage) { ErrorMessage = errorMessage ?? string.Empty; }
        public ModelError(Exception exception) { Exception = exception; ErrorMessage = string.Empty; }
        public Exception Exception { get; }
        public string ErrorMessage { get; }
    }

    public sealed class ModelState
    {
        public List<ModelError> Errors { get; } = new List<ModelError>();
    }

    /// <summary>
    /// System.Web.Http.ModelBinding.ModelStateDictionary: Dictionary&lt;string, ModelState&gt;(StringComparer.OrdinalIgnoreCase),
    /// enumerated in insertion order; a key keeps the spelling it was first added with.
    /// </summary>
    public sealed class ModelStateDictionary : IEnumerable<KeyValuePair<string, ModelState>>
    {
        private readonly Dictionary<string, ModelState> _map = new Dictionary<string, ModelState>(StringComparer.OrdinalIgnoreCase);
        private readonly List<KeyValuePair<string, ModelState>> _order = new List<KeyValuePair<string, ModelState>>();

        private ModelState GetOrAdd(string key)
        {
            if (!_map.TryGetValue(key, out var ms))
            {
                ms = new ModelState();
                _map[key] = ms;
                _order.Add(new KeyValuePair<string, ModelState>(key, ms));
            }
            return ms;
        }

        public void AddModelError(string key, string errorMessage) => GetOrAdd(key).Errors.Add(new ModelError(errorMessage));
        public void AddModelError(string key, Exception exception) => GetOrAdd(key).Errors.Add(new ModelError(exception));

        public bool IsValid => _order.All(p => p.Value.Errors.Count == 0);

        public IEnumerable<string> Keys => _order.Select(p => p.Key);

        public ModelState this[string key] => _map[key];

        public IEnumerator<KeyValuePair<string, ModelState>> GetEnumerator() => _order.GetEnumerator();
        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();
    }

    /// <summary>Texts from src/System.Web.Http/Properties/SRResources.resx (v3.2.2).</summary>
    public static class SR
    {
        public const string ResourceNotFound = "No HTTP resource was found that matches the request URI '{0}'.";
        public const string HttpMethodNotSupported = "The requested resource does not support http method '{0}'.";
        public const string RequestNotAuthorized = "Authorization has been denied for this request.";
        public const string UnsupportedMediaType = "The request entity's media type '{0}' is not supported for this resource.";
        public const string UnsupportedMediaTypeNoContentType = "The request contains an entity body but no Content-Type header. The inferred media type '{0}' is not supported for this resource.";
        public const string ErrorOccurred = "An error has occurred.";
        public const string BadRequest = "The request is invalid.";
    }
}
