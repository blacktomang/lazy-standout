import fs from "node:fs";
import type { ToolName } from "@resumemate/shared";
import * as applicationsService from "../services/applications.ts";
import * as cvService from "../services/cv.ts";
import { recordActivity } from "../activity.ts";

type Input = Record<string, unknown>;

function numberInput(input: Input, key: string): number {
  const value = input[key];
  if (typeof value !== "number") {
    throw new Error(`${key} must be a number`);
  }
  return value;
}

function stringInput(input: Input, key: string, fallback = ""): string {
  const value = input[key];
  return typeof value === "string" ? value : fallback;
}

function requiredStringInput(input: Input, key: string): string {
  const value = stringInput(input, key).trim();
  if (!value) {
    throw new Error(`${key} is required`);
  }
  return value;
}

function optionalStringArray(input: Input, key: string): string[] | undefined {
  const value = input[key];
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    throw new Error(`${key} must be an array of strings`);
  }
  return value.map(String);
}

export async function handleTool(
  userId: number,
  name: ToolName,
  input: Input,
): Promise<unknown> {
  switch (name) {
    case "save_application": {
      const result = applicationsService.createApplication(userId, {
        jobUrl: stringInput(input, "jobUrl"),
        source: stringInput(input, "source"),
        company: stringInput(input, "company"),
        role: stringInput(input, "role"),
        jdText: requiredStringInput(input, "jdText"),
        jdResponsibilities: optionalStringArray(input, "jdResponsibilities"),
        jdRequirements: optionalStringArray(input, "jdRequirements"),
        status: input.status as applicationsService.SaveApplicationInput["status"],
        tags: optionalStringArray(input, "tags"),
      });
      recordActivity(userId, "agent", name, `Saved ${result.company} — ${result.role}`);
      return result;
    }

    case "get_application": {
      const result = applicationsService.getApplication(
        userId,
        numberInput(input, "id"),
      );
      if (!result) {
        throw new Error("Application not found");
      }
      return result;
    }

    case "list_applications": {
      return applicationsService.listApplications(userId, {
        status: stringInput(input, "status") || undefined,
        company: stringInput(input, "company") || undefined,
        tag: stringInput(input, "tag") || undefined,
      });
    }

    case "update_application": {
      const result = applicationsService.updateApplication(
        userId,
        numberInput(input, "id"),
        {
          jobUrl: input.jobUrl as string | undefined,
          source: input.source as string | undefined,
          company: input.company as string | undefined,
          role: input.role as string | undefined,
          jdText: input.jdText as string | undefined,
          jdResponsibilities: optionalStringArray(input, "jdResponsibilities"),
          jdRequirements: optionalStringArray(input, "jdRequirements"),
          status: input.status as applicationsService.UpdateApplicationInput["status"],
          matchScore: input.matchScore as number | null | undefined,
          matchNotes: input.matchNotes as string | null | undefined,
          gapAnalysis: input.gapAnalysis as string | null | undefined,
          tailoredCv: input.tailoredCv as string | null | undefined,
          coverLetter: input.coverLetter as string | null | undefined,
          interviewPrep: input.interviewPrep as string | null | undefined,
          connectStatus: input.connectStatus as applicationsService.UpdateApplicationInput["connectStatus"],
          recruiterNotes: input.recruiterNotes as string | null | undefined,
          interviewStage: input.interviewStage as applicationsService.UpdateApplicationInput["interviewStage"],
          interviewNotes: input.interviewNotes as string | null | undefined,
          rejectionReason: input.rejectionReason as string | null | undefined,
          learnings: input.learnings as string | null | undefined,
          tags: optionalStringArray(input, "tags"),
        },
      );
      if (!result) {
        throw new Error("Application not found");
      }
      recordActivity(userId, "agent", name, `Updated ${result.company} — ${result.role}`);
      return result;
    }

    case "score_match":
    case "analyze_cv_gaps":
    case "generate_cover_letter":
    case "tailor_cv":
    case "prepare_interview": {
      const application = applicationsService.getApplication(
        userId,
        numberInput(input, "id"),
      );
      if (!application) {
        throw new Error("Application not found");
      }
      const cv = cvService.ensureCv(userId);
      return {
        applicationId: application.id,
        company: application.company,
        role: application.role,
        storedJdText: application.jdText,
        masterCv: cv.content,
        note: "Use only the storedJdText and masterCv above to perform the requested judgment. Persist your result by calling update_application with the relevant field.",
      };
    }

    case "retrospective": {
      const rejected = applicationsService
        .listApplications(userId, { status: "rejected" })
        .map((summary) =>
          applicationsService.getApplication(userId, summary.id)!,
        );
      return {
        rejectedApplications: rejected,
        note: "Reason across the rejectedApplications above and return exactly one concrete, actionable improvement.",
      };
    }

    case "propose_cv_edit": {
      const proposal = cvService.proposeCvEdit(
        userId,
        stringInput(input, "proposedContent"),
      );
      recordActivity(userId, "agent", name, "Proposed a master CV edit");
      return proposal;
    }

    case "save_cv": {
      const cv = cvService.saveCv(userId, stringInput(input, "content"));
      recordActivity(userId, "agent", name, "Updated the master CV");
      return cv;
    }

    case "get_cv": {
      const cv = cvService.ensureCv(userId);
      return {
        id: cv.id,
        content: cv.content,
        isEmpty: cv.content.trim().length === 0,
      };
    }

    case "search_applications": {
      return applicationsService.searchApplications(
        userId,
        stringInput(input, "query"),
      );
    }

    case "get_cv_attachment": {
      const attachment = cvService.getCvAttachment(
        userId,
        numberInput(input, "id"),
      );
      if (!attachment) {
        throw new Error("Attachment not found");
      }
      const buffer = fs.readFileSync(attachment.storedPath);
      return {
        id: attachment.id,
        name: attachment.originalName,
        mimeType: attachment.mimeType,
        dataUrl: `data:${attachment.mimeType};base64,${buffer.toString("base64")}`,
      };
    }

    default: {
      throw new Error(`Unknown tool: ${name}`);
    }
  }
}
