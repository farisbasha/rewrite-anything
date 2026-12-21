// Web API 5.2.2's formatters and content negotiation (System.Net.Http.Formatting, AspNetWebStack v3.2.2, Apache-2.0),
// re-implemented: the default formatter list of HttpConfiguration is JsonMediaTypeFormatter, XmlMediaTypeFormatter,
// FormUrlEncodedMediaTypeFormatter, JQueryMvcFormUrlEncodedFormatter; DefaultContentNegotiator picks the writer.

using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http.Headers;
using System.Runtime.CompilerServices;
using System.Runtime.Serialization;
using System.Text;
using System.Xml;
using Microsoft.AspNetCore.Http;
using Newtonsoft.Json;
using Newtonsoft.Json.Serialization;

namespace HomeCinema.WebApi
{
    public enum FormatterKind { Json, Xml, FormUrlEncoded, JQueryMvcFormUrlEncoded }

    public sealed class Formatter
    {
        public FormatterKind Kind;
        public string[] SupportedMediaTypes;
        public Encoding[] SupportedEncodings;

        // UTF8Encoding(encoderShouldEmitUTF8Identifier: false, throwOnInvalidBytes: true) and
        // UnicodeEncoding(bigEndian: false, byteOrderMark: true, throwOnInvalidBytes: true): the SupportedEncodings of
        // the JSON and XML formatters (BaseJsonMediaTypeFormatter / XmlMediaTypeFormatter constructors).
        static readonly Encoding[] TextEncodings = { new UTF8Encoding(false, true), new UnicodeEncoding(false, true, true) };

        public static readonly Formatter Json = new Formatter { Kind = FormatterKind.Json, SupportedMediaTypes = new[] { "application/json", "text/json" }, SupportedEncodings = TextEncodings };
        public static readonly Formatter Xml = new Formatter { Kind = FormatterKind.Xml, SupportedMediaTypes = new[] { "application/xml", "text/xml" }, SupportedEncodings = TextEncodings };
        public static readonly Formatter Form = new Formatter { Kind = FormatterKind.FormUrlEncoded, SupportedMediaTypes = new[] { "application/x-www-form-urlencoded" }, SupportedEncodings = new Encoding[0] };
        public static readonly Formatter JQueryForm = new Formatter { Kind = FormatterKind.JQueryMvcFormUrlEncoded, SupportedMediaTypes = new[] { "application/x-www-form-urlencoded" }, SupportedEncodings = new Encoding[0] };

        public static readonly Formatter[] All = { Json, Xml, Form, JQueryForm };

        public bool CanWriteType(Type type)
        {
            switch (Kind)
            {
                case FormatterKind.Json: return true;
                // XmlMediaTypeFormatter.CanWriteType: a DataContractSerializer must be creatable; CreateDefaultSerializer
                // first forces a data contract (XsdDataContractExporter.GetRootElementName), which fails for an anonymous
                // type (no data contract: read-only properties, no parameterless constructor).
                case FormatterKind.Xml: return !IsAnonymous(type);
                default: return false; // the form formatters only read
            }
        }

        public bool CanReadType(Type type)
        {
            switch (Kind)
            {
                case FormatterKind.Json: return true;
                case FormatterKind.Xml: return !IsAnonymous(type);
                // FormUrlEncodedMediaTypeFormatter reads FormDataCollection and JToken only
                case FormatterKind.FormUrlEncoded: return type == typeof(Newtonsoft.Json.Linq.JToken);
                default: return true;
            }
        }

        static bool IsAnonymous(Type t) =>
            t.IsDefined(typeof(CompilerGeneratedAttribute), false) && t.Name.Contains("AnonymousType", StringComparison.Ordinal);

        /// <summary>MediaTypeFormatter.SelectCharacterEncoding: the content's charset if supported, else the first encoding.</summary>
        public Encoding SelectCharacterEncoding(string contentTypeHeader)
        {
            if (contentTypeHeader != null && MediaTypeHeaderValue.TryParse(contentTypeHeader, out var ct) && !string.IsNullOrWhiteSpace(ct.CharSet))
            {
                foreach (var e in SupportedEncodings)
                    if (ct.CharSet.Equals(e.WebName, StringComparison.OrdinalIgnoreCase)) return e;
            }
            return SupportedEncodings.Length > 0 ? SupportedEncodings[0] : null;
        }
    }

    public sealed class NegotiationResult
    {
        public Formatter Formatter;
        public string MediaType;
        public Encoding Encoding;
        public string ContentType => Encoding == null ? MediaType : MediaType + "; charset=" + Encoding.WebName;
    }

    public static class ContentNegotiator
    {
        enum Ranking { None, CanWriteType, RequestWithMediaTypeMapping, AcceptLiteral, AcceptSubtypeRange, AcceptAllRange, RequestMediaType }

        sealed class Match
        {
            public Formatter Formatter; public string MediaType; public double Quality; public Ranking Ranking;
        }

        /// <summary>The Accept header as System.Net.Http parses it (Web API copies request headers without validation and
        /// reads request.Headers.Accept); values that do not parse are dropped.</summary>
        static List<MediaTypeWithQualityHeaderValue> Accept(HttpRequest request)
        {
            var list = new List<MediaTypeWithQualityHeaderValue>();
            var holder = new System.Net.Http.HttpRequestMessage().Headers;
            foreach (var v in request.Headers["Accept"])
                if (v != null) holder.TryAddWithoutValidation("Accept", v);
            foreach (var a in holder.Accept) list.Add(a);
            return list;
        }

        // MediaTypeWithQualityHeaderValueComparer.QualityComparer (System.Net.Http.Formatting)
        static int CompareQuality(MediaTypeWithQualityHeaderValue x, MediaTypeWithQualityHeaderValue y)
        {
            double qx = x.Quality ?? 1.0, qy = y.Quality ?? 1.0;
            int r = qx.CompareTo(qy);
            if (r != 0) return r;
            Split(x.MediaType, out var tx, out var sx);
            Split(y.MediaType, out var ty, out var sy);
            if (!string.Equals(tx, ty, StringComparison.OrdinalIgnoreCase))
            {
                if (tx == "*") return -1;
                if (ty == "*") return 1;
                if (sx == "*" && sy != "*") return -1;
                if (sx != "*" && sy == "*") return 1;
            }
            else if (!string.Equals(sx, sy, StringComparison.OrdinalIgnoreCase))
            {
                if (sx == "*") return -1;
                if (sy == "*") return 1;
            }
            return 0;
        }

        static void Split(string mt, out string type, out string sub)
        {
            int i = mt.IndexOf('/');
            type = i < 0 ? mt : mt.Substring(0, i);
            sub = i < 0 ? "" : mt.Substring(i + 1);
        }

        /// <summary>MediaTypeHeaderValueExtensions.IsSubsetOf(mediaType1, mediaType2, out range) for a parameterless
        /// mediaType1 (the formatters' supported media types have no parameters).</summary>
        static bool IsSubsetOf(string supported, string set, out Ranking range)
        {
            Split(supported, out var t1, out var s1);
            Split(set, out var t2, out var s2);
            range = Ranking.AcceptLiteral;
            if (t2 == "*" && s2 == "*") { range = Ranking.AcceptAllRange; return true; }
            if (!string.Equals(t1, t2, StringComparison.OrdinalIgnoreCase)) return false;
            if (s2 == "*") { range = Ranking.AcceptSubtypeRange; return true; }
            return string.Equals(s1, s2, StringComparison.OrdinalIgnoreCase);
        }

        public static bool IsSubsetOf(string supported, string set) => IsSubsetOf(supported, set, out _);

        // XmlHttpRequestHeaderMapping, added to JsonMediaTypeFormatter.MediaTypeMappings by its constructor:
        // "x-requested-with: XMLHttpRequest" (substring, ignore case) -> application/json, only when the request has no
        // Accept header or only "*/*".
        static double XhrMapping(HttpRequest request, List<MediaTypeWithQualityHeaderValue> accept)
        {
            if (accept.Count == 0 || (accept.Count == 1 && accept[0].MediaType == "*/*"))
            {
                foreach (var v in request.Headers["x-requested-with"])
                    if (v != null && v.IndexOf("XMLHttpRequest", StringComparison.OrdinalIgnoreCase) >= 0) return 1.0;
            }
            return 0;
        }

        static Match UpdateBestMatch(Match current, Match potential)
        {
            if (potential == null) return current;
            if (current != null) return potential.Quality > current.Quality ? potential : current;
            return potential;
        }

        /// <summary>DefaultContentNegotiator.Negotiate (ComputeFormatterMatches + SelectResponseMediaTypeFormatter +
        /// SelectResponseCharacterEncoding); ExcludeMatchOnTypeOnly is false, so a type match always exists.</summary>
        public static NegotiationResult Negotiate(Type type, HttpRequest request)
        {
            var accept = Accept(request);
            var sorted = accept.Count > 1
                ? accept.OrderByDescending(a => a, Comparer<MediaTypeWithQualityHeaderValue>.Create(CompareQuality)).ToList()
                : accept;
            string requestContentType = request.ContentType;
            MediaTypeHeaderValue.TryParse(requestContentType ?? "", out var requestMediaType);

            var matches = new List<Match>();
            foreach (var f in Formatter.All)
            {
                if (!f.CanWriteType(type)) continue;
                if (f.Kind == FormatterKind.Json)
                {
                    double q = XhrMapping(request, accept);
                    if (q > 0) { matches.Add(new Match { Formatter = f, MediaType = "application/json", Quality = q, Ranking = Ranking.RequestWithMediaTypeMapping }); continue; }
                }
                Match m = null;
                foreach (var a in sorted)
                {
                    foreach (var smt in f.SupportedMediaTypes)
                    {
                        double q = a.Quality ?? 1.0;
                        if (q != 0 && IsSubsetOf(smt, a.MediaType, out var range))
                        {
                            m = new Match { Formatter = f, MediaType = smt, Quality = q, Ranking = range };
                            break;
                        }
                    }
                    if (m != null) break;
                }
                if (m != null) { matches.Add(m); continue; }
                if (requestMediaType != null && requestMediaType.MediaType != null)
                {
                    foreach (var smt in f.SupportedMediaTypes)
                        if (IsSubsetOf(smt, requestMediaType.MediaType, out _)) { m = new Match { Formatter = f, MediaType = smt, Quality = 1.0, Ranking = Ranking.RequestMediaType }; break; }
                    if (m != null) { matches.Add(m); continue; }
                }
                matches.Add(new Match { Formatter = f, MediaType = f.SupportedMediaTypes[0], Quality = 1.0, Ranking = Ranking.CanWriteType });
            }

            Match onType = null, mapping = null, literal = null, subtype = null, all = null, onRequest = null;
            foreach (var m in matches)
            {
                switch (m.Ranking)
                {
                    case Ranking.CanWriteType: if (onType == null) onType = m; break;
                    case Ranking.RequestWithMediaTypeMapping: mapping = UpdateBestMatch(mapping, m); break;
                    case Ranking.AcceptLiteral: literal = UpdateBestMatch(literal, m); break;
                    case Ranking.AcceptSubtypeRange: subtype = UpdateBestMatch(subtype, m); break;
                    case Ranking.AcceptAllRange: all = UpdateBestMatch(all, m); break;
                    case Ranking.RequestMediaType: if (onRequest == null) onRequest = m; break;
                }
            }
            if (mapping != null)
            {
                var o = mapping;
                o = UpdateBestMatch(o, literal); o = UpdateBestMatch(o, subtype); o = UpdateBestMatch(o, all);
                if (o != mapping) mapping = null;
            }
            Match best = null;
            if (mapping != null) best = mapping;
            else if (literal != null || subtype != null || all != null)
            {
                best = UpdateBestMatch(best, literal); best = UpdateBestMatch(best, subtype); best = UpdateBestMatch(best, all);
            }
            else if (onRequest != null) best = onRequest;
            else best = onType;
            if (best == null) return null;

            return new NegotiationResult { Formatter = best.Formatter, MediaType = best.MediaType, Encoding = SelectResponseEncoding(request, best.Formatter) };
        }

        static Encoding SelectResponseEncoding(HttpRequest request, Formatter f)
        {
            if (f.SupportedEncodings.Length == 0) return null;
            var holder = new System.Net.Http.HttpRequestMessage().Headers;
            foreach (var v in request.Headers["Accept-Charset"])
                if (v != null) holder.TryAddWithoutValidation("Accept-Charset", v);
            var charsets = holder.AcceptCharset.ToList();
            if (charsets.Count > 1)
                charsets = charsets.OrderByDescending(c => c.Quality ?? 1.0).ToList();
            foreach (var c in charsets)
                foreach (var e in f.SupportedEncodings)
                    if ((c.Quality ?? 1.0) != 0 && (c.Value.Equals(e.WebName, StringComparison.OrdinalIgnoreCase) || c.Value == "*"))
                        return e;
            return f.SelectCharacterEncoding(request.ContentType);
        }
    }

    public static class Serialization
    {
        /// <summary>BaseJsonMediaTypeFormatter.CreateDefaultSerializerSettings: the contract resolver, MissingMemberHandling
        /// Ignore, TypeNameHandling None; everything else is Json.NET's default (ISO dates, round-trip kind, no indent).</summary>
        public static JsonSerializerSettings JsonSettings() => new JsonSerializerSettings
        {
            ContractResolver = new DefaultContractResolver(),
            MissingMemberHandling = MissingMemberHandling.Ignore,
            TypeNameHandling = TypeNameHandling.None,
        };

        public static byte[] Write(NegotiationResult n, Type declaredType, object value)
        {
            var ms = new MemoryStream();
            if (n.Formatter.Kind == FormatterKind.Json)
            {
                // JsonMediaTypeFormatter.WriteToStream: JsonTextWriter over a StreamWriter in the selected encoding
                using (var sw = new StreamWriter(ms, n.Encoding, 1024, leaveOpen: true))
                using (var jw = new JsonTextWriter(sw) { CloseOutput = false })
                {
                    JsonSerializer.Create(JsonSettings()).Serialize(jw, value);
                    jw.Flush();
                }
            }
            else
            {
                // XmlMediaTypeFormatter: DataContractSerializer for the declared type; WriterSettings OmitXmlDeclaration,
                // CloseOutput false, CheckCharacters false, Encoding = the selected encoding.
                var settings = new XmlWriterSettings { OmitXmlDeclaration = true, CloseOutput = false, CheckCharacters = false, Encoding = n.Encoding };
                using (var xw = XmlWriter.Create(ms, settings))
                    new DataContractSerializer(declaredType).WriteObject(xw, value);
            }
            return ms.ToArray();
        }
    }
}
