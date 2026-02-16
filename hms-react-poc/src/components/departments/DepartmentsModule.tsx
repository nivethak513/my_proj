import { Building2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { infrastructureApi } from "@/api/modules";
import MasterDataModule, { type FormFieldDef } from "@/components/master-data/MasterDataModule";

export default function DepartmentsModule() {
  const { data: hospitals = [] } = useQuery({
    queryKey: ["hospitals-lookup"],
    queryFn: async () => {
      const data = await infrastructureApi.hospitals.list();
      return data as { id: string; name: string }[];
    },
  });

  const formFields: FormFieldDef[] = [
    { key: "name", label: "Name", required: true, placeholder: "Department name" },
    { key: "code", label: "Code", placeholder: "e.g. CARD" },
    { key: "hospital_id", label: "Hospital", type: "select", options: hospitals.map(h => ({ value: h.id, label: h.name })) },
    { key: "department_type", label: "Type", placeholder: "e.g. Clinical, Support" },
    { key: "phone", label: "Phone", placeholder: "+1 234 567 890" },
    { key: "email", label: "Email", placeholder: "dept@hospital.com" },
  ];

  return (
    <MasterDataModule
      title="Department"
      table="departments"
      icon={Building2}
      keyOrder={["name", "code", "hospital_name", "hospital_id", "department_type", "phone", "email", "is_active", "created_at", "updated_at"]}
      formFields={formFields}
    />
  );
}
