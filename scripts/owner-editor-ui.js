const portrait = document.querySelector("#portrait");
const photoForm = document.querySelector("#photo-form");
const projectForm = document.querySelector("#project-form");
const projectStatus = document.querySelector("#project-status");
const formTitle = document.querySelector("#form-title");
const rebuild = document.querySelector("#rebuild");
const newProject = document.querySelector("#new-project");
const viewDraft = document.querySelector("#view-draft");
const projectList = document.querySelector("#projects");
const submitProject = projectForm.querySelector('button[type="submit"]');
const upload = document.querySelector("#attachments");
const attachmentList = document.querySelector("#attachment-list");
const originalMedia = document.querySelector("#original-media");
const originalOptions = document.querySelector("#original-options");
let current = null;
let attachments = [];
let busy = false;

async function post(path, type, body) {
  const response = await fetch("/__owner/" + path, {
    method: "POST", headers: { "Content-Type": type, "X-Portfolio-Editor": "1" }, body,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message);
  return result;
}

function setBusy(value) {
  busy = value;
  for (const button of [...projectForm.querySelectorAll("button, input, select, textarea"), ...projectList.querySelectorAll("button")]) {
    button.disabled = value;
  }
}

function actionButton(label, name, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "secondary";
  button.textContent = label;
  if (name) button.setAttribute("aria-label", name);
  button.addEventListener("click", onClick);
  return button;
}

async function loadProjects() {
  const response = await fetch("/__owner/projects");
  if (!response.ok) throw new Error("The project list could not be loaded.");
  const { projects } = await response.json();
  const items = projects.map(project => {
    const item = document.createElement("li");
    const identity = document.createElement("div");
    const name = document.createElement(project.href ? "a" : "strong");
    if (project.href) name.href = project.href;
    name.textContent = project.name;
    identity.append(name);
    if (project.archived) {
      const status = document.createElement("small");
      status.textContent = "Removed";
      identity.append(status);
    }
    const controls = document.createElement("div");
    if (project.archived) {
      controls.append(actionButton("Restore", "Restore " + project.name, () => updatePreview({ action: "restore", slug: project.slug })));
    } else {
      controls.append(actionButton("Edit", "Edit " + project.name, () => editProject(project)));
      controls.append(actionButton("Remove", "Remove " + project.name, () => {
        if (!busy && window.confirm("Remove " + project.name + " and its media from the preview? You can restore the project later.")) {
          updatePreview({ action: "archive", slug: project.slug });
        }
      }));
    }
    item.append(identity, controls);
    return item;
  });
  projectList.replaceChildren(...items);
}

function renderAttachments() {
  attachmentList.replaceChildren(...attachments.map(attachment => {
    const item = document.createElement("li");
    const category = attachment.type === "image" ? "Photo" : "Video";
    const titleLabel = document.createElement("label");
    titleLabel.textContent = category + " title";
    const title = document.createElement("input");
    title.required = true;
    title.maxLength = 140;
    title.value = attachment.label;
    title.addEventListener("input", () => { attachment.label = title.value; });
    titleLabel.append(title);
    const descriptionLabel = document.createElement("label");
    descriptionLabel.textContent = category + " description";
    const description = document.createElement("textarea");
    description.rows = 2;
    description.maxLength = 800;
    description.value = attachment.description;
    description.addEventListener("input", () => { attachment.description = description.value; });
    descriptionLabel.append(description);
    const remove = actionButton("Remove " + category.toLowerCase(), null, () => {
      attachments = attachments.filter(item => item !== attachment);
      renderAttachments();
    });
    item.append(titleLabel, descriptionLabel, remove);
    return item;
  }));
}

function originalLabel(key, project) {
  if (key === "cover") return "Original cover";
  if (key === "preview") return "Original preview video";
  if (key === "demo") return "Original demonstration video";
  return project.media?.frames.find(frame => frame.file === key)?.label || key;
}

function editProject(project, focus = true) {
  current = project;
  projectForm.reset();
  attachments = project?.attachments?.map(item => ({ ...item })) || [];
  formTitle.textContent = project ? "Edit " + project.name : "Add a project";
  submitProject.textContent = project ? "Save project changes" : "Save project draft";
  newProject.hidden = !project;
  viewDraft.hidden = true;
  originalMedia.hidden = !project?.originalMedia.length;
  originalOptions.replaceChildren();
  if (project) {
    for (const field of projectForm.querySelectorAll('input[type="text"], input:not([type]), select, textarea')) {
      if (typeof project[field.name] === "string") field.value = project[field.name];
    }
    projectForm.elements.technologies.value = project.stack.join(", ");
    projectForm.elements.capabilities.value = (project.capabilities || []).join("\n");
    projectForm.elements.architecture.value = (project.architecture || []).map(step => step.name + " | " + step.description).join("\n");
    projectForm.elements.usePhotoCover.checked = Boolean(project.usePhotoCover);
    for (const key of project.originalMedia) {
      const label = document.createElement("label");
      label.className = "option";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.dataset.originalKey = key;
      input.checked = !project.hiddenMedia?.includes(key);
      label.append(input, document.createTextNode(originalLabel(key, project)));
      originalOptions.append(label);
    }
  }
  renderAttachments();
  if (focus) formTitle.focus();
}

const types = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", webm: "video/webm" };
function fileType(file) {
  return types[file.name.split(".").pop()?.toLowerCase()] || file.type || "application/octet-stream";
}

upload.addEventListener("change", async () => {
  const files = [...upload.files];
  if (busy || !files.length) return;
  if (files.length + attachments.length > 24) {
    projectStatus.textContent = "A project can have up to 24 uploaded files.";
    upload.value = "";
    return;
  }
  setBusy(true);
  try {
    for (const file of files) {
      projectStatus.textContent = "Uploading " + file.name + "…";
      const result = await post("upload", fileType(file), file);
      const label = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
      attachments.push({ ...result, label: label.slice(0, 140) || "Project " + result.type, description: "" });
    }
    projectStatus.textContent = "Media ready. Save the project to show it in the preview.";
  } catch (error) {
    projectStatus.textContent = error.message;
  } finally {
    upload.value = "";
    renderAttachments();
    setBusy(false);
  }
});

photoForm.addEventListener("submit", async event => {
  event.preventDefault();
  const status = document.querySelector("#photo-status");
  const button = photoForm.querySelector("button");
  const photo = new FormData(photoForm).get("photo");
  button.disabled = true;
  status.textContent = "Saving photo…";
  try {
    const result = await post("portrait", fileType(photo), photo);
    portrait.src = "/__review/portrait.webp?v=" + Date.now();
    status.textContent = result.message;
    photoForm.reset();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

async function updatePreview(project) {
  if (busy) return;
  setBusy(true);
  viewDraft.hidden = true;
  projectStatus.textContent = "Rebuilding the preview…";
  try {
    const result = await post(project ? "projects" : "rebuild", "application/json", JSON.stringify(project ?? {}));
    if (project && (!project.action || project.slug === current?.slug)) editProject(null, false);
    projectStatus.textContent = result.message;
    viewDraft.href = result.href;
    viewDraft.hidden = false;
    await loadProjects();
  } catch (error) {
    projectStatus.textContent = error.message;
    await loadProjects().catch(() => {});
  } finally {
    setBusy(false);
  }
}

projectForm.addEventListener("submit", event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(projectForm));
  const hiddenMedia = [...originalOptions.querySelectorAll("input:not(:checked)")].map(input => input.dataset.originalKey);
  updatePreview({ ...values, slug: current?.slug, attachments, hiddenMedia, usePhotoCover: projectForm.elements.usePhotoCover.checked });
});
newProject.addEventListener("click", () => editProject(null));
rebuild.addEventListener("click", () => updatePreview());
loadProjects().catch(error => { projectStatus.textContent = error.message; });
