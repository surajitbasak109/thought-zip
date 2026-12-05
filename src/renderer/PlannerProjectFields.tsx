import type { ConversationExportFormat } from "@core/project-files";
import type { Project, onboardingFileKinds } from "@core/project";
import { ConversationExports } from "@/ConversationExports";
import { LocalDrafts } from "@/LocalDrafts";
import { OnboardingFields } from "@/OnboardingFields";
import {
  CatalogFields,
  IdeaFields,
  PlannerSection,
  secondaryButton,
  TextField,
  TextList,
} from "@/PlannerFields";
import { RequirementsReference } from "@/RequirementsReference";
import { TechnologyFields } from "@/TechnologyFields";

export function PlannerProjectFields({
  project,
  openedProject,
  update,
  directoryText,
  onDirectoryChange,
  invalidTopic,
  disabled,
  importing,
  exporting,
  pickOnboardingFile,
  importConversations,
  exportConversations,
}: {
  project: Project;
  openedProject: number;
  update: (changes: Partial<Project>) => void;
  directoryText: string | null;
  onDirectoryChange: (text: string) => void;
  invalidTopic: boolean;
  disabled: boolean;
  importing: boolean;
  exporting: boolean;
  pickOnboardingFile: (
    kind: (typeof onboardingFileKinds)[number],
  ) => Promise<void>;
  importConversations: () => Promise<void>;
  exportConversations: (format: ConversationExportFormat) => Promise<void>;
}) {
  return (
    <fieldset disabled={disabled} className="mt-6 min-w-0 space-y-4">
      <div className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-7">
        <TextField
          label="Topic name"
          value={project.topicName}
          required
          errorId={invalidTopic ? "planner-feedback" : undefined}
          onChange={(topicName) => update({ topicName })}
        />
      </div>
      <PlannerSection title="Idea">
        <IdeaFields
          idea={project.idea ?? {}}
          onChange={(idea) => update({ idea })}
        />
      </PlannerSection>
      <LocalDrafts
        key={openedProject}
        context={{ topicName: project.topicName, idea: project.idea }}
      />
      <PlannerSection title="Onboarding files">
        <OnboardingFields
          onboarding={project.onboarding ?? {}}
          onToggle={(kind, selected) => {
            if (!selected) {
              const onboarding = { ...project.onboarding };
              delete onboarding[kind];
              update({ onboarding });
              return;
            }
            update({
              onboarding: {
                ...project.onboarding,
                [kind]: {
                  selected: true,
                  filename: project.onboarding?.[kind]?.filename,
                  content: project.onboarding?.[kind]?.content,
                },
              },
            });
          }}
          onChoose={pickOnboardingFile}
        />
      </PlannerSection>
      <PlannerSection title="Requirements">
        <TechnologyFields
          stack={project.technology?.stack ?? {}}
          onChange={(stack) => update({ technology: { stack } })}
          directoryText={directoryText}
          onDirectoryChange={(text) => {
            onDirectoryChange(text);
          }}
        />
        <RequirementsReference project={project} />
      </PlannerSection>
      <PlannerSection title="Product catalog">
        <CatalogFields
          products={project.productCatalog ?? []}
          onChange={(productCatalog) => update({ productCatalog })}
        />
      </PlannerSection>
      <PlannerSection title="Assistant conversations">
        <button
          type="button"
          className={secondaryButton}
          onClick={importConversations}
        >
          {importing ? "Importing…" : "Import text files"}
        </button>
        <TextList
          label="Conversations"
          itemLabel="Conversation"
          values={project.assistantConversations}
          onChange={(assistantConversations) =>
            update({ assistantConversations })
          }
          multiline
        />
        {(project.assistantConversations ?? []).some((text) => text.trim()) && (
          <ConversationExports
            pending={exporting}
            onExport={exportConversations}
          />
        )}
      </PlannerSection>
    </fieldset>
  );
}
