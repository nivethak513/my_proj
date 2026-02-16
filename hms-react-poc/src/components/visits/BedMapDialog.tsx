import { Bed, UserPlus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useWards, useBeds } from "@/hooks/useAppointments";
import { useVisits, useUpdateVisit, type Visit } from "@/hooks/useVisits";
import { toast } from "sonner";

const statusColor: Record<string, string> = {
  available: "bg-emerald-100 border-emerald-300 text-emerald-700",
  occupied: "bg-red-100 border-red-300 text-red-700",
  maintenance: "bg-amber-100 border-amber-300 text-amber-700",
  reserved: "bg-blue-100 border-blue-300 text-blue-700",
};

interface BedMapDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedVisit?: Visit | null;
}

export const BedMapDialog = ({ open, onOpenChange, selectedVisit }: BedMapDialogProps) => {
  const { data: wards = [] } = useWards();
  const { data: beds = [] } = useBeds();
  const { data: visits = [] } = useVisits();
  const updateVisit = useUpdateVisit();

  const activeVisits = visits.filter(
    (v) => ["open", "in_progress"].includes(v.status) && v.bed && v.ward
  );

  const getPatientForBed = (wardName: string, bedNumber: string) =>
    activeVisits.find((v) => v.ward === wardName && v.bed === bedNumber);

  const handleBedClick = (bed: any, wardName: string) => {
    if (!selectedVisit) return;

    const patient = getPatientForBed(wardName, bed.bed_number);
    if (patient || bed.status !== "available") {
      toast.error("This bed is not available");
      return;
    }

    if (window.confirm(`Assign ${selectedVisit.patient_name} to Bed ${bed.bed_number} in ${wardName}?`)) {
      updateVisit.mutate({
        id: selectedVisit.id,
        ward: wardName,
        bed: bed.bed_number,
        visit_type: "ipd" // Automatically switch to IPD if booking a bed
      }, {
        onSuccess: () => {
          onOpenChange(false);
        }
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm font-semibold">
            <Bed className="h-4 w-4 text-primary" /> Bed Map
          </DialogTitle>
          <DialogDescription className="text-[11px]">
            {selectedVisit ? (
              <span className="flex items-center gap-1.5 text-primary font-medium">
                <UserPlus className="h-3 w-3" /> Select an available bed for {selectedVisit.patient_name}
              </span>
            ) : (
              "View current bed occupancy across all wards."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-4 text-[10px] mb-2">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-300" /> Available</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-red-300" /> Occupied</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-amber-300" /> Maintenance</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-blue-300" /> Reserved</span>
        </div>

        {wards.length === 0 ? (
          <div className="text-center text-muted-foreground py-8 text-sm">No wards configured</div>
        ) : (
          <div className="space-y-4">
            {wards.map((ward) => {
              const wardBeds = beds.filter((b) => b.ward_id === ward.id);
              const occupiedCount = wardBeds.filter((b) => {
                const patient = getPatientForBed(ward.name, b.bed_number);
                return patient || b.status === "occupied";
              }).length;

              return (
                <div key={ward.id} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold">{ward.name}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {occupiedCount}/{wardBeds.length} occupied
                    </Badge>
                  </div>
                  {wardBeds.length === 0 ? (
                    <div className="text-xs text-muted-foreground">No beds in this ward</div>
                  ) : (
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                      {wardBeds.map((bed) => {
                        const patient = getPatientForBed(ward.name, bed.bed_number);
                        const isOccupied = !!patient || bed.status === "occupied";
                        const effectiveStatus = patient ? "occupied" : bed.status || "available";
                        const isSelectable = selectedVisit && !isOccupied && bed.status === "available";

                        return (
                          <div
                            key={bed.id}
                            onClick={() => handleBedClick(bed, ward.name)}
                            className={`p-2 rounded-md border text-center transition-all ${statusColor[effectiveStatus] || statusColor.available
                              } ${isSelectable ? "cursor-pointer hover:ring-2 hover:ring-primary/50 hover:brightness-95" : "cursor-default"}`}
                          >
                            <div className="text-[11px] font-bold">{bed.bed_number}</div>
                            {patient && (
                              <div className="text-[9px] truncate mt-0.5" title={patient.patient_name}>
                                {patient.patient_name}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
