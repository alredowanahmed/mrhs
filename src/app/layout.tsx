import type { Metadata } from 'next';
import './globals.css';
import { I18nProvider } from '@/lib/i18n/context';

export const metadata: Metadata = {
  metadataBase: new URL('https://madanpur-rahmania.edu.bd'),
  title: 'Madanpur Rahmania High School - মদনপুর রহমানিয়া উচ্চ বিদ্যালয় (EIIN: 112380)',
  description: 'Official digital platform for Madanpur Rahmania High School (মদনপুর রহমানিয়া উচ্চ বিদ্যালয়), EIIN 112380, Bandar, Narayanganj. Established 1937. Classes 6–10 secondary academic programs under Dhaka Education Board.',
  openGraph: {
    title: 'Madanpur Rahmania High School - মদনপুর রহমানিয়া উচ্চ বিদ্যালয় (EIIN: 112380)',
    description: 'Official institutional platform for Madanpur Rahmania High School, Bandar, Narayanganj. Established 1937. Secondary curricula, admissions, notices, and facilities.',
    type: 'website',
    locale: 'bn_BD',
    siteName: 'Madanpur Rahmania High School',
    images: [
      {
        url: '/assets/images/madanpur_school_crest_clean.png',
        width: 600,
        height: 600,
        alt: 'Madanpur Rahmania High School Crest',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Madanpur Rahmania High School (EIIN: 112380)',
    description: 'Official institutional platform for Madanpur Rahmania High School, Bandar, Narayanganj. Established 1937.',
    images: ['/assets/images/madanpur_school_crest_clean.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bn" className="scroll-smooth">
      <body className="antialiased selection:bg-amber-400 selection:text-slate-900" suppressHydrationWarning>
        {/* Compatibility patch: ensure window.fetch is configurable and writable for browser extensions */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var currentFetch = window.fetch;
                  var setter = function(newFetch) {
                    currentFetch = newFetch;
                  };
                  var getter = function() {
                    return currentFetch;
                  };

                  try {
                    Object.defineProperty(window, 'fetch', {
                      get: getter,
                      set: setter,
                      configurable: true,
                      enumerable: true
                    });
                  } catch(e) {}

                  try {
                    if (window.Window && window.Window.prototype) {
                      Object.defineProperty(window.Window.prototype, 'fetch', {
                        get: getter,
                        set: setter,
                        configurable: true,
                        enumerable: true
                      });
                    }
                  } catch(e) {}
                } catch(e) {}
              })();
            `,
          }}
        />
        {/* Structured Data (Schema.org JSON-LD) for EducationalOrganization */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'EducationalOrganization',
              name: 'Madanpur Rahmania High School',
              alternateName: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়',
              identifier: 'EIIN-112380',
              foundingDate: '1937',
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'Madanpur Bus Stand Adjacent, Dhaka-Chittagong Highway',
                addressLocality: 'Bandar',
                addressRegion: 'Narayanganj',
                postalCode: '1411',
                addressCountry: 'BD',
              },
              geo: {
                '@type': 'GeoCoordinates',
                latitude: '23.6874',
                longitude: '90.5471',
              },
              url: 'https://madanpur-rahmania.edu.bd',
              logo: 'https://madanpur-rahmania.edu.bd/assets/images/madanpur_school_crest_clean.png',
              description:
                'Official institutional portal of Madanpur Rahmania High School (EIIN 112380), Est. 1937 in Bandar, Narayanganj. Secondary education under Board of Intermediate and Secondary Education, Dhaka.',
            }),
          }}
        />
        <I18nProvider>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
