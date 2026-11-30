import Link from "next/link";
import { notFound } from "next/navigation";
import ApplicationForm from "@/app/components/ApplicationForm";
import { getApplication } from "@/lib/data";
import { updateApplicationAction } from "../../actions";

export default async function EditApplication({ params, searchParams }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) notFound();

  const application = await getApplication(id);
  if (!application) notFound();

  const query = await searchParams;

  return (
    <div className="page-stack application-form-page">
      <div className="page-heading page-heading-compact">
        <div>
          <p className="eyebrow">Application details</p>
          <h1>Edit application</h1>
          <p className="page-description">{application.role} at {application.company}</p>
        </div>
      </div>
      {query?.error && <p className="form-error" role="alert">{query.error}</p>}
      <div className="form-card">
        <ApplicationForm
          action={updateApplicationAction}
          application={application}
          submitLabel="Save changes"
        />
      </div>
      <p className="form-cancel"><Link href={`/applications/${id}`}>← Back to application</Link></p>
    </div>
  );
}
