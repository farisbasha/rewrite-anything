import * as React from 'react';
import { titleClass } from '../components/Title';
import { Lead } from '../components/Lead';
import { SubTitle } from '../components/SubTitle';
import { P } from '../components/P';
import { A } from 'app/components/A';
import { GithubRepoForm } from './GithubRepoForm';
import { ThemeSwitch } from './ThemeSwitch';
import { LanguageSwitch } from './LanguageSwitch';
import { ReactComponent as StateIcon } from './assets/state.svg';
import { ReactComponent as CSSIcon } from './assets/css.svg';
import { ReactComponent as INTLIcon } from './assets/intl.svg';
import { ReactComponent as TSLogo } from './assets/ts.svg';
import { ReactComponent as RouteIcon } from './assets/route.svg';
import { ReactComponent as SEOIcon } from './assets/seo.svg';
import { ReactComponent as InstantFeedbackIcon } from './assets/instant-feedback.svg';
import { ReactComponent as ScaffoldingIcon } from './assets/scaffolding.svg';
import { ReactComponent as CodeAnalysisIcon } from './assets/code-analysis.svg';
import { useTranslation } from 'react-i18next';
import { Link } from 'app/components/Link';
import { messages } from '../messages';

export function Features() {
  const { t } = useTranslation();

  return (
    <>
      {/* style.09: the original rendered Title with as="h2" */}
      <h2 className={titleClass}>Features</h2>
      <Lead>
        Crafted for <strong>highly scalable</strong>,{' '}
        <strong>easily maintainable</strong> and{' '}
        <strong>highly performant</strong> React.js applications with a focus on{' '}
        <strong>best DX</strong> and <strong>best practices</strong>.
      </Lead>
      <ul className="p-0 mt-[6.25rem] mx-0 mb-0">
        <li className="flex mt-[6.25rem] mr-0 mb-[6.25rem] ml-[2.25rem]">
          <StateIcon className="feature-icon w-[6.25rem] h-[6.25rem] mr-[2.25rem] shrink-0" />
          <div className="flex-1">
            <SubTitle>Predictable State</SubTitle>
            <P>
              Build easy to test and debug, flexible and extensible applications
              using{' '}
              <A
                href="https://redux.js.org/basics/usage-with-react"
                target="_blank"
                rel="noopener noreferrer"
              >
                Redux
              </A>
              . Unidirectional data flow allows for change logging and time
              travel debugging.{' '}
              <A
                href="https://github.com/zalmoxisus/redux-devtools-extension"
                target="_blank"
                rel="noopener noreferrer"
              >
                Install Chrome Redux Dev Tools
              </A>{' '}
              to see how your application's state changes and travel in time to
              debug. Type any github username below and see it in action with
              Redux Dev Tools.
            </P>
            <GithubRepoForm />
          </div>
        </li>
        <li className="flex mt-[6.25rem] mr-0 mb-[6.25rem] ml-[2.25rem]">
          <CSSIcon className="feature-icon w-[6.25rem] h-[6.25rem] mr-[2.25rem] shrink-0" />
          <div className="flex-1">
            <SubTitle>Next Generation CSS</SubTitle>
            <P>
              Write composable CSS that’s co-located with your components for
              complete modularity. Ship only the styles that are on the page for
              the best performance. Generate application-wide styles and themes
              for your components. Change the theme below to see how easy and
              intuitive theming can ever be!
            </P>
            <ThemeSwitch />
          </div>
        </li>
        <li className="flex mt-[6.25rem] mr-0 mb-[6.25rem] ml-[2.25rem]">
          <INTLIcon className="feature-icon w-[6.25rem] h-[6.25rem] mr-[2.25rem] shrink-0" />
          <div className="flex-1">
            <SubTitle>{t(messages.i18nTitle())} </SubTitle>
            <P>
              {t(messages.i18nDescription())}
              <br />
              <small>
                (Only some of the features below are translated to demonstrate
                an example)
              </small>
            </P>
            <LanguageSwitch />
          </div>
        </li>
        <li className="flex mt-[6.25rem] mr-0 mb-[6.25rem] ml-[2.25rem]">
          <RouteIcon className="feature-icon w-[6.25rem] h-[6.25rem] mr-[2.25rem] shrink-0" />
          <div className="flex-1">
            <SubTitle>{t(...messages.routingTitle())}</SubTitle>
            <P>
              {t(messages.routingDescription())}
              <br />
              <small>
                Go to our{' '}
                <Link to={process.env.PUBLIC_URL + '/notfound'}>/NotFound</Link>{' '}
                page to see how routing works
              </small>
            </P>
          </div>
        </li>
        <li className="flex mt-[6.25rem] mr-0 mb-[6.25rem] ml-[2.25rem]">
          <InstantFeedbackIcon className="feature-icon w-[6.25rem] h-[6.25rem] mr-[2.25rem] shrink-0" />
          <div className="flex-1">
            <SubTitle>{t(messages.feedbackTitle())}</SubTitle>
            <P>{t(messages.feedbackDescription())}</P>
          </div>
        </li>
        <li className="flex mt-[6.25rem] mr-0 mb-[6.25rem] ml-[2.25rem]">
          <ScaffoldingIcon className="feature-icon w-[6.25rem] h-[6.25rem] mr-[2.25rem] shrink-0" />
          <div className="flex-1">
            <SubTitle>{t(messages.scaffoldingTitle())}</SubTitle>
            <P>{t(messages.scaffoldingDescription())}</P>
          </div>
        </li>
        <li className="flex mt-[6.25rem] mr-0 mb-[6.25rem] ml-[2.25rem]">
          <SEOIcon className="feature-icon w-[6.25rem] h-[6.25rem] mr-[2.25rem] shrink-0" />
          <div className="flex-1">
            <SubTitle>SEO</SubTitle>
            <P>
              Supports SEO (document head tags management) for search engines
              that support indexing of JavaScript content.
            </P>
          </div>
        </li>
        <li className="flex mt-[6.25rem] mr-0 mb-[6.25rem] ml-[2.25rem]">
          <TSLogo className="feature-icon w-[6.25rem] h-[6.25rem] mr-[2.25rem] shrink-0" />
          <div className="flex-1">
            <SubTitle>TypeScript</SubTitle>
            <P>
              Typescript is the key to scalability. Build self-documented code,
              easy-to-debug code and create maintainable large applications and
              codebases with a highly productive development experience.
            </P>
          </div>
        </li>
        <li className="flex mt-[6.25rem] mr-0 mb-[6.25rem] ml-[2.25rem]">
          <CodeAnalysisIcon className="feature-icon w-[6.25rem] h-[6.25rem] mr-[2.25rem] shrink-0" />
          <div className="flex-1">
            <SubTitle>Static Code Analysis</SubTitle>
            <P>
              Focus on writing new features without worrying about formatting or
              code quality. With the right editor setup, your code will
              automatically be formatted and linted as you work.
            </P>
          </div>
        </li>
      </ul>
    </>
  );
}
