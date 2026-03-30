export const metadata = {
  title: "Chuck API",
  description: "Next.js API for Chuck jokes",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
