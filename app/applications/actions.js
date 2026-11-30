"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import {
  changeApplicationStage,
  createApplication,
  deleteApplication,
  matchApplicationSkills,
  STAGES,
  updateApplication,
} from "@/lib/data";

const MAX_COMPANY_LENGTH = 100;
const MAX_ROLE_LENGTH = 150;
const MAX_URL_LENGTH = 500;
const MAX_POSTING_LENGTH = 30000;
const MAX_NOTES_LENGTH = 5000;

function readText(formData, field) {
  const value = formData.get(field);
  return typeof value === "string" ? value.trim() : "";
}

function readId(formData, field) {
  const rawValue = formData.get(field);
  if (typeof rawValue !== "string" || !/^\d+$/.test(rawValue)) return null;
  const value = Number(rawValue);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function readApplication(formData) {
  const company = readText(formData, "company");
  const role = readText(formData, "role");
  const postingUrl = readText(formData, "postingUrl");
  const postingText = readText(formData, "postingText");
  const notes = readText(formData, "notes");

  if (!company) return { error: "Enter a company name." };
  if (!role) return { error: "Enter a job title or role." };
  if (company.length > MAX_COMPANY_LENGTH) {
    return { error: `Company names must be ${MAX_COMPANY_LENGTH} characters or fewer.` };
  }
  if (role.length > MAX_ROLE_LENGTH) {
    return { error: `Job titles must be ${MAX_ROLE_LENGTH} characters or fewer.` };
  }
  if (postingUrl.length > MAX_URL_LENGTH) {
    return { error: `Job posting links must be ${MAX_URL_LENGTH} characters or fewer.` };
  }
  if (postingText.length > MAX_POSTING_LENGTH) {
    return { error: `Job posting text must be ${MAX_POSTING_LENGTH} characters or fewer.` };
  }
  if (notes.length > MAX_NOTES_LENGTH) {
    return { error: `Notes must be ${MAX_NOTES_LENGTH} characters or fewer.` };
  }

  if (postingUrl) {
    try {
      const url = new URL(postingUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return { error: "The job posting link must start with http:// or https://." };
      }
    } catch {
      return { error: "Enter a valid job posting URL, or leave the link blank." };
    }
  }

  return { values: { company, role, postingUrl, postingText, notes } };
}

function backTo(path, message) {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function createApplicationAction(formData) {
  const { values, error } = readApplication(formData);
  if (error) backTo("/applications/new", error);

  const id = await createApplication(values);
  // Keep Section A's real skills matcher in the save workflow.
  await matchApplicationSkills(id, values.postingText);

  refresh();
  redirect(`/applications/${id}`);
}

export async function updateApplicationAction(formData) {
  const id = readId(formData, "applicationId");
  if (!id) backTo("/applications", "The application ID is invalid.");

  const { values, error } = readApplication(formData);
  if (error) backTo(`/applications/${id}/edit`, error);

  const result = await updateApplication(id, values);
  if (!result) backTo("/applications", "That application could not be found.");

  // Rematch only when the posting text changes. The matcher adds newly found
  // skills without removing skills the user has manually added.
  if (result.postingTextChanged) {
    await matchApplicationSkills(id, values.postingText);
  }

  refresh();
  redirect(`/applications/${id}`);
}

export async function changeApplicationStageAction(formData) {
  const id = readId(formData, "applicationId");
  const stage = readText(formData, "stage");
  if (!id) backTo("/applications", "The application ID is invalid.");
  if (!STAGES.includes(stage)) backTo(`/applications/${id}`, "Choose a valid application stage.");

  const changed = await changeApplicationStage(id, stage);
  if (!changed) backTo("/applications", "That application could not be found.");

  refresh();
  redirect(`/applications/${id}`);
}

export async function deleteApplicationAction(formData) {
  const id = readId(formData, "applicationId");
  if (!id) backTo("/applications", "The application ID is invalid.");

  const deleted = await deleteApplication(id);
  if (!deleted) backTo("/applications", "That application could not be found.");

  refresh();
  redirect("/applications");
}
