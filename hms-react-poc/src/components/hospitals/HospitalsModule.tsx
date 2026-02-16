import { Hospital } from "lucide-react";
import MasterDataModule, { type FormFieldDef } from "@/components/master-data/MasterDataModule";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const formFields: FormFieldDef[] = [
  { key: "name", label: "Name", required: true, placeholder: "Hospital name" },
  { key: "code", label: "Code", placeholder: "e.g. CGH" },
  { key: "address", label: "Address", placeholder: "Street address" },
  { key: "city", label: "City", placeholder: "City" },
  { key: "state", label: "State", placeholder: "State / Region" },
  { key: "phone", label: "Phone", placeholder: "+1 234 567 890" },
  { key: "email", label: "Email", placeholder: "info@hospital.com" },
];

export default function HospitalsModule() {
  return (
    <MasterDataModule
      title="Hospital"
      table="hospitals"
      icon={Hospital}
      keyOrder={["hospital_slug", "name", "code", "address", "city", "state", "phone", "email", "is_active", "created_at", "updated_at"]}
      hideColumns={["id"]}
      headerOverrides={{ hospital_slug: "Hospital ID" }}
      formFields={formFields}
      rowMapper={(row) => {
        // If the backend already has a Hospital ID value, keep it as-is.
        if (row.hospital_slug) {
          return row;
        }

        const namePart = slugify(String(row.code || row.name || "hospital")).slice(0, 16);
        const idPart = String(row.id || "").replace(/-/g, "").slice(0, 6).toLowerCase();
        return {
          ...row,
          hospital_slug: `hosp-${namePart}${idPart ? `-${idPart}` : ""}`,
        };
      }}
    />
  );
}
