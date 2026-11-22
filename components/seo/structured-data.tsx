export default function StructuredData({
  data,
}: {
  data: Record<string, unknown> | Record<string, unknown>[];
}) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        // "<" escaped so text like "</script>" in a description cannot break out.
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
