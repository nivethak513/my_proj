import { BedDouble } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { infrastructureApi } from "@/api/modules";
import MasterDataModule, { type FormFieldDef } from "@/components/master-data/MasterDataModule";

export default function WardsModule() {
  const { data: departments = [] } = useQuery({
    queryKey: ["departments-lookup"],
    queryFn: async () => {
      const data = await infrastructureApi.departments.list();
      return data as { id: string; name: string }[];
    },
  });

  const formFields: FormFieldDef[] = [
    { key: "name", label: "Name", required: true, placeholder: "Ward name" },
    { key: "code", label: "Code", placeholder: "e.g. CARD-W1" },
    { key: "department_id", label: "Department", required: true, type: "select", options: departments.map(d => ({ value: d.id, label: d.name })) },
    { key: "ward_type", label: "Type", type: "select", options: [{ value: "general", label: "General" }, { value: "icu", label: "ICU" }, { value: "nicu", label: "NICU" }, { value: "picu", label: "PICU" }, { value: "maternity", label: "Maternity" }, { value: "surgical", label: "Surgical" }, { value: "isolation", label: "Isolation" }] },
    { key: "capacity", label: "Capacity", type: "number", placeholder: "e.g. 20" },
  ];

  return (
    <MasterDataModule
      title="Ward"
      table="wards"
      icon={BedDouble}
      keyOrder={["name", "code", "department_name", "department_id", "ward_type", "capacity", "is_active", "created_at", "updated_at"]}
      formFields={formFields}
    />
  );
}
