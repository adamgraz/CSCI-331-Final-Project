import Link from "next/link";
import ApplicationForm from "@/app/components/ApplicationForm";
import { createApplicationAction } from "../actions";

export default async function NewApplication({ searchParams }) {
  const params = await searchParams;

  return (
    <div className="page-stack application-form-page">
      <div className="page-heading page-heading-compact">
        <div>
          <p className="eyebrow">Career workspace</p>
          <h1>Add an application</h1>
          <p className="page-description">Save a new opportunity and keep its details in one place.</p>
        </div>
      </div>
      {params?.error && <p className="form-error" role="alert">{params.error}</p>}
      <div className="form-card">
        <ApplicationForm action={createApplicationAction} submitLabel="Save application" />
      </div>
      <p className="form-cancel"><Link href="/applications">← Back to applications</Link></p>
    </div>
  );
}
