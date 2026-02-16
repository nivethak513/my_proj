import { Bed } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { infrastructureApi } from "@/api/modules";
import MasterDataModule, { type FormFieldDef } from "@/components/master-data/MasterDataModule";

export default function BedsModule() {
  const { data: wards = [] } = useQuery({
    queryKey: ["wards-lookup"],
    queryFn: async () => {
      const data = await infrastructureApi.wards.list();
      return data as { id: string; name: string }[];
    },
  });

  const formFields: FormFieldDef[] = [
    { key: "bed_number", label: "Bed Number", required: true, placeholder: "e.g. B-001" },
    { key: "ward_id", label: "Ward", required: true, type: "select", options: wards.map(w => ({ value: w.id, label: w.name })) },
    { key: "bed_type", label: "Bed Type", type: "select", options: [{ value: "general", label: "General" }, { value: "icu", label: "ICU" }, { value: "electric", label: "Electric" }, { value: "bariatric", label: "Bariatric" }, { value: "pediatric", label: "Pediatric" }, { value: "low", label: "Low" }] },
    { key: "status", label: "Status", type: "select", options: [{ value: "available", label: "Available" }, { value: "occupied", label: "Occupied" }, { value: "maintenance", label: "Maintenance" }, { value: "reserved", label: "Reserved" }] },
  ];

  return (
    <MasterDataModule
      title="Bed"
      table="beds"
      icon={Bed}
      keyOrder={["bed_number", "name", "ward_name", "ward_id", "bed_type", "status", "is_active", "created_at", "updated_at"]}
      formFields={formFields}
    />
  );
}
