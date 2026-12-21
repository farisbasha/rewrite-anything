import { ev, filesMatching } from '../lib.js';
import type { Detector } from '../types.js';

/**
 * An ASP.NET Web API 2 service on .NET Framework: a classic (non-SDK) `*.csproj` that references System.Web.Http
 * (the Microsoft.AspNet.WebApi.Core package), or a `packages.config` that lists Microsoft.AspNet.WebApi. An SDK-style
 * project (`Sdk="Microsoft.NET.Sdk.Web"`) is ASP.NET Core and belongs to the aspnet-core detector.
 */
const WEB_API_REF = /<Reference\s+Include="System\.Web\.Http[,"]|Microsoft\.AspNet\.WebApi\.Core\.\d/;

export const aspnetWebapi: Detector = {
  id: 'aspnet-webapi',
  title: 'ASP.NET Web API 2',
  language: 'C#',
  frameworkId: 'aspnet-webapi',
  kind: 'backend',
  manifests: ['*.csproj', 'packages.config'],
  detect(v) {
    const proj = v.match(/\.csproj$/).find((f) => {
      const t = v.text(f) ?? '';
      return !/<Project\s+Sdk=/.test(t) && WEB_API_REF.test(t);
    });
    const pkgs = v.text('packages.config') ?? '';
    const pkg = /<package\s+id="Microsoft\.AspNet\.WebApi(?:\.Core)?"\s+version="([^"]+)"/.exec(pkgs);
    if (!proj && !pkg) return undefined;
    const t = proj ? (v.text(proj) ?? '') : '';
    const tfm = /<TargetFrameworkVersion>v?([^<]+)</.exec(t)?.[1];
    const version = pkg?.[1] ?? /Microsoft\.AspNet\.WebApi\.Core\.(\d[\d.]*\d)\\/.exec(t)?.[1];
    const controllers = filesMatching(v, ['.cs'], /:\s*ApiController\b|\[RoutePrefix\(/, 40);
    const config = filesMatching(v, ['.cs'], /MapHttpAttributeRoutes\(|MapHttpRoute\(/, 4);
    const ef = /<package\s+id="EntityFramework"/.test(pkgs) || /EntityFramework\.\d/.test(t);
    const web = v.text('Web.config') ?? '';
    const sqlServer = /providerName="System\.Data\.SqlClient"/.test(web);
    return {
      language: 'C#',
      version,
      kind: 'backend',
      platforms: ['server'],
      entrypoints: v.exists('Global.asax.cs') ? ['Global.asax.cs'] : [],
      routes: {
        source: controllers.length || config.length ? 'files' : 'none',
        files: [...new Set([...config, ...controllers])],
      },
      commands: {
        install: 'nuget restore',
        build: 'msbuild /p:Configuration=Release',
      },
      ports: [],
      database:
        ef || sqlServer
          ? { engines: sqlServer ? ['sqlserver'] : [], orm: ef ? 'entity-framework-6' : undefined }
          : undefined,
      packageManager: 'nuget',
      features: [
        ...(config.some((f) => /MapHttpAttributeRoutes\(/.test(v.text(f) ?? ''))
          ? ['attribute-routing']
          : []),
        ...(tfm ? [`net-framework-${tfm}`] : []),
      ],
      confidence: proj && pkg ? 0.95 : 0.85,
      evidence: [
        ...(proj ? [ev(proj, 'classic project referencing System.Web.Http')] : []),
        ...(pkg ? [ev('packages.config', `Microsoft.AspNet.WebApi ${pkg[1]}`)] : []),
      ],
    };
  },
};
