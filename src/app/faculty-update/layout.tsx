import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'শিক্ষক প্রোফাইল যাচাই ও হালনাগাদ ফর্ম | মদনপুর রহমানিয়া উচ্চ বিদ্যালয়',
  description: 'Madanpur Rahmania High School internal faculty verification and profile update form.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function FacultyUpdateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
