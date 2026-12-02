// A project's link, labelled "GitHub" for github.com addresses and "Link" otherwise.
// Links are only saved after the server checks they start with http:// or https://.
export default function ProjectLink({ url }) {
  if (!url) return null;
  let label = "Link";
  try {
    if (new URL(url).hostname === "github.com") label = "GitHub";
  } catch {
    return null;
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  );
}
