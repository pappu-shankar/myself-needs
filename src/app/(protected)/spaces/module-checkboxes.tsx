import type { SpaceModule } from "@/modules/core/auth/spaces-store";
import { Choice, ChoiceGroup } from "@/components/ui/checkbox";
import { MODULE_LABELS } from "./space-labels";

/** One `modules` checkbox per space module, as a labelled fieldset. */
export function ModuleCheckboxes({
  modules,
  defaultChecked,
  legend = "Modules",
  idPrefix,
}: {
  modules: readonly SpaceModule[];
  defaultChecked: readonly SpaceModule[];
  legend?: string;
  idPrefix: string;
}) {
  return (
    <ChoiceGroup legend={legend}>
      <div className="grid grid-cols-2 gap-x-2 sm:grid-cols-3">
        {modules.map((module) => (
          <Choice
            key={module}
            id={`${idPrefix}-${module}`}
            name="modules"
            value={module}
            defaultChecked={defaultChecked.includes(module)}
            label={MODULE_LABELS[module]}
          />
        ))}
      </div>
    </ChoiceGroup>
  );
}
