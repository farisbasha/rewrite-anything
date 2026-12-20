// From pages/faq.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { FaqItem, FaqQuestion } from '../site/Faq';
import { R } from '../site/Reveal';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"FAQ - EduMaster","footer":"list","validate":false,"banner":true};

export function Faq() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              FAQ
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <span>
                FAQ
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Help Center
              </span>
              <h2>
                Frequently Asked Questions
              </h2>
              <p>
                Find answers to common questions about our programs and admissions.
              </p>
            </R>
            <div className="faq-list">
              <FaqItem className="faq-item reveal reveal-delay-1">
                <FaqQuestion aria-controls="faq-ans-1">
                  {"How do I enroll in a course? "}
                  <span className="icon">
                    +
                  </span>
                </FaqQuestion>
                <div className="faq-item__answer" id="faq-ans-1">
                  <p>
                    Browse our course catalog, select your desired program, and complete the online application form. Our admissions team will review your application and contact you within 48 hours.
                  </p>
                </div>
              </FaqItem>
              <FaqItem className="faq-item reveal reveal-delay-2">
                <FaqQuestion aria-controls="faq-ans-2">
                  {"Are there any prerequisites? "}
                  <span className="icon">
                    +
                  </span>
                </FaqQuestion>
                <div className="faq-item__answer" id="faq-ans-2">
                  <p>
                    Prerequisites vary by course. Basic courses typically require no prior knowledge, while advanced programs may require foundational understanding. Check individual course pages for details.
                  </p>
                </div>
              </FaqItem>
              <FaqItem className="faq-item reveal reveal-delay-3">
                <FaqQuestion aria-controls="faq-ans-3">
                  {"Can I get a refund? "}
                  <span className="icon">
                    +
                  </span>
                </FaqQuestion>
                <div className="faq-item__answer" id="faq-ans-3">
                  <p>
                    We offer a 14-day money-back guarantee. If you're not satisfied with your course within the first two weeks, we'll provide a full refund, no questions asked.
                  </p>
                </div>
              </FaqItem>
              <FaqItem className="faq-item reveal reveal-delay-4">
                <FaqQuestion aria-controls="faq-ans-4">
                  {"How long do I have access? "}
                  <span className="icon">
                    +
                  </span>
                </FaqQuestion>
                <div className="faq-item__answer" id="faq-ans-4">
                  <p>
                    You'll have lifetime access to all course materials you've enrolled in, including any future updates to the curriculum. Learn at your own pace with no deadlines.
                  </p>
                </div>
              </FaqItem>
              <FaqItem className="faq-item reveal reveal-delay-5">
                <FaqQuestion aria-controls="faq-ans-5">
                  {"Do I get a certificate? "}
                  <span className="icon">
                    +
                  </span>
                </FaqQuestion>
                <div className="faq-item__answer" id="faq-ans-5">
                  <p>
                    Yes! Upon completing a course, you'll receive a digital certificate recognized by industry partners. Professional and Enterprise plan members receive accredited, shareable certificates.
                  </p>
                </div>
              </FaqItem>
              <FaqItem className="faq-item reveal reveal-delay-1">
                <FaqQuestion aria-controls="faq-ans-6">
                  {"Is financial aid available? "}
                  <span className="icon">
                    +
                  </span>
                </FaqQuestion>
                <div className="faq-item__answer" id="faq-ans-6">
                  <p>
                    We offer need-based scholarships and flexible payment plans. Contact our admissions team to discuss financial aid options and see if you qualify.
                  </p>
                </div>
              </FaqItem>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
