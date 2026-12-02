"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createProject, deleteProject, updateProject } from "@/lib/data";

// Server Actions for adding, editing and deleting projects by hand. Each one checks
// the form, calls lib/data.js, then opens the next page. A problem with the form
// sends you back with the message in ?error=, the same way the Applications pages do.

const MAX_NAME = 100;
const MAX_DESCRIPTION = 1000;
const MAX_LINK = 500;

function text(formData, field) {
  const value = formData.get(field);
  return typeof value === "string" ? value.trim() : "";
}

// A positive whole number from a hidden field, or null.
function id(value) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

// Checks the name, description and link. Returns { values } or { error }.
function readProject(formData) {
  const name = text(formData, "name");
  const description = text(formData, "description");
  const repoUrl = text(formData, "repoUrl");

  if (!name) return { error: "Enter a project name." };
  if (name.length > MAX_NAME) return { error: `Names must be ${MAX_NAME} characters or fewer.` };
  if (description.length > MAX_DESCRIPTION) {
    return { error: `Descriptions must be ${MAX_DESCRIPTION} characters or fewer.` };
  }
  if (repoUrl.length > MAX_LINK) return { error: `Links must be ${MAX_LINK} characters or fewer.` };

  // Only web links. Anything else, like javascript:, could run code when clicked.
  if (repoUrl) {
    let url;
    try {
      url = new URL(repoUrl);
    } catch {
      return { error: "Enter a valid link, or leave it blank." };
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return { error: "Links must start with http:// or https://." };
    }
  }
  return { values: { name, description, repoUrl } };
}

function backTo(path, message) {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function createProjectAction(formData) {
  const { values, error } = readProject(formData);
  if (error) backTo("/projects/new", error);

  const skillIds = formData.getAll("skillId").map(id).filter(Boolean);
  const result = await createProject(values, skillIds);
  if (result.error) backTo("/projects/new", result.error);

  refresh();
  redirect(`/projects/${result.id}`);
}

export async function updateProjectAction(formData) {
  const projectId = id(formData.get("projectId"));
  if (!projectId) backTo("/projects", "The project ID is invalid.");

  const { values, error } = readProject(formData);
  if (error) backTo(`/projects/${projectId}`, error);

  const result = await updateProject(projectId, values);
  if (result.error) backTo(`/projects/${projectId}`, result.error);

  refresh();
  redirect(`/projects/${projectId}`);
}

export async function deleteProjectAction(formData) {
  const projectId = id(formData.get("projectId"));
  if (!projectId) backTo("/projects", "The project ID is invalid.");

  const deleted = await deleteProject(projectId, formData.get("clearSkills") === "on");
  if (!deleted) backTo("/projects", "That project could not be found.");

  refresh();
  redirect("/projects");
}
