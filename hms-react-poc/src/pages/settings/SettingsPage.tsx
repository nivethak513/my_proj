import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Settings, Barcode, Hash, Clock, Monitor, Globe, Save, Loader2, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useSettings, useUpsertSetting } from "@/hooks/useSettings";

const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState("general");
  const { data: allSettings = [], isLoading } = useSettings();
  const upsertSetting = useUpsertSetting();

  const getSetting = (key: string, fallback: string) => allSettings.find(s => s.key === key)?.value ?? fallback;

  const [dateFormat, setDateFormat] = useState("DD/MM/YYYY");
  const [timeFormat, setTimeFormat] = useState("HH:mm");
  const [autoLogout, setAutoLogout] = useState("30");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [barcodeFormat, setBarcodeFormat] = useState("code128");
  const [barcodeLength, setBarcodeLength] = useState("6");
  const [barcodePrefix, setBarcodePrefix] = useState("P");
  const [barcodeSep, setBarcodeSep] = useState("-");
  const [barcodeStart, setBarcodeStart] = useState("1");
  const [visitFormat, setVisitFormat] = useState("date_based");
  const [visitLength, setVisitLength] = useState("8");
  const [visitPrefix, setVisitPrefix] = useState("V");
  const [visitSep, setVisitSep] = useState("-");
  const [mrnFormat, setMrnFormat] = useState("date_based");
  const [mrnLength, setMrnLength] = useState("6");
  const [mrnPrefix, setMrnPrefix] = useState("MRN");
  const [mrnSep, setMrnSep] = useState("-");
  const [mrnStart, setMrnStart] = useState("1");

  useEffect(() => {
    if (allSettings.length > 0) {
      setDateFormat(getSetting("date_format", "DD/MM/YYYY"));
      setTimeFormat(getSetting("time_format", "HH:mm"));
      setAutoLogout(getSetting("auto_logout", "30"));
      setTimezone(getSetting("timezone", "Asia/Kolkata"));
      setBarcodeFormat(getSetting("barcode_format", "code128"));
      setBarcodeLength(getSetting("barcode_length", "10"));
      setBarcodePrefix(getSetting("barcode_prefix", "MRN"));
      setBarcodeSep(getSetting("barcode_separator", "-"));
      setBarcodeStart(getSetting("barcode_start", "1"));
      setVisitFormat(getSetting("visit_format", "date_based"));
      setVisitLength(getSetting("visit_length", "8"));
      setVisitPrefix(getSetting("visit_prefix", "V"));
      setVisitSep(getSetting("visit_separator", "-"));
      setMrnFormat(getSetting("mrn_format", "date_based"));
      setMrnLength(getSetting("mrn_length", "6"));
      setMrnPrefix(getSetting("mrn_prefix", "MRN"));
      setMrnSep(getSetting("mrn_separator", "-"));
      setMrnStart(getSetting("mrn_start", "1"));
    }
  }, [allSettings]);

  const handleSave = () => {
    const settings = [
      { key: "date_format", value: dateFormat, category: "general" },
      { key: "time_format", value: timeFormat, category: "general" },
      { key: "auto_logout", value: autoLogout, category: "general" },
      { key: "timezone", value: timezone, category: "general" },
      { key: "barcode_format", value: barcodeFormat, category: "barcode" },
      { key: "barcode_length", value: barcodeLength, category: "barcode" },
      { key: "barcode_prefix", value: barcodePrefix, category: "barcode" },
      { key: "barcode_separator", value: barcodeSep, category: "barcode" },
      { key: "barcode_start", value: barcodeStart, category: "barcode" },
      { key: "visit_format", value: visitFormat, category: "visit" },
      { key: "visit_length", value: visitLength, category: "visit" },
      { key: "visit_prefix", value: visitPrefix, category: "visit" },
      { key: "visit_separator", value: visitSep, category: "visit" },
      { key: "mrn_format", value: mrnFormat, category: "mrn" },
      { key: "mrn_length", value: mrnLength, category: "mrn" },
      { key: "mrn_prefix", value: mrnPrefix, category: "mrn" },
      { key: "mrn_separator", value: mrnSep, category: "mrn" },
      { key: "mrn_start", value: mrnStart, category: "mrn" },
    ];
    settings.forEach(s => upsertSetting.mutate(s));
  };

  const getDateFormat = (fmt: string) => {
    return fmt.replace(/DD/g, "dd").replace(/YY/g, "yy");
  };

  const datePreview = format(new Date(), getDateFormat(dateFormat));
  const timePreview = format(new Date(), timeFormat);
  const barcodePreview = `${barcodePrefix}${barcodeSep}${String(parseInt(barcodeStart) || 1).padStart(parseInt(barcodeLength) || 10, "0")}`;
  const visitPreview = (() => {
    const paddedSeq = String(1).padStart(parseInt(visitLength) || 8, "0");
    switch (visitFormat) {
      case "sequential": return `${visitPrefix}${visitSep}${paddedSeq}`;
      case "date_based": return `${visitPrefix}${visitSep}${new Date().getFullYear()}${visitSep}${paddedSeq}`;
      case "hospital_date": return `${visitPrefix}${visitSep}${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}${visitSep}${paddedSeq}`;
      default: return `${visitPrefix}${visitSep}${new Date().getFullYear()}${visitSep}${paddedSeq}`;
    }
  })();
  const mrnPreviewValue = (() => {
    const paddedSeq = String(parseInt(mrnStart) || 1).padStart(parseInt(mrnLength) || 6, "0");
    switch (mrnFormat) {
      case "sequential": return `${mrnPrefix}${mrnSep}${paddedSeq}`;
      case "date_based": return `${mrnPrefix}${mrnSep}${new Date().getFullYear()}${mrnSep}${paddedSeq}`;
      case "hospital_date": return `${mrnPrefix}${mrnSep}${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}${mrnSep}${paddedSeq}`;
      default: return `${mrnPrefix}${mrnSep}${new Date().getFullYear()}${mrnSep}${paddedSeq}`;
    }
  })();

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Settings className="h-4 w-4 text-primary" /> Settings</h1></div>
        <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" onClick={handleSave} disabled={upsertSetting.isPending}>{upsertSetting.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Changes</Button>
      </div>
      <Tabs value={activeTab} onValueChange={setActiveTab}><TabsList><TabsTrigger value="general">General</TabsTrigger><TabsTrigger value="barcode">Barcode Config</TabsTrigger><TabsTrigger value="visit">Visit Numbers</TabsTrigger><TabsTrigger value="mrn">MRN Config</TabsTrigger></TabsList>
        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold flex items-center gap-2"><Globe className="h-4 w-4 text-primary" /> General Settings</CardTitle>
              <CardDescription className="text-xs">Core application configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Date Format</Label>
                  <Select value={dateFormat} onValueChange={setDateFormat}>
                    <SelectTrigger className="h-7"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                      <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                      <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Time Format</Label>
                  <Select value={timeFormat} onValueChange={setTimeFormat}>
                    <SelectTrigger className="h-7"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="HH:mm">24-hour (HH:mm)</SelectItem>
                      <SelectItem value="hh:mm A">12-hour (hh:mm A)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label className="text-xs font-medium">Auto Logout (minutes)</Label><Input type="number" value={autoLogout} onChange={(e) => setAutoLogout(e.target.value)} className="h-8" /></div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger className="h-7"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Asia/Kolkata">Asia/Kolkata (IST)</SelectItem>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="America/New_York">America/New_York (EST)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Separator />
              <div className="p-4 rounded-lg bg-muted/50">
                <Label className="text-xs font-medium text-muted-foreground">Preview</Label>
                <div className="mt-2 flex gap-8">
                  <div>
                    <div className="text-[10px] text-muted-foreground uppercase mb-1">Date</div>
                    <div className="font-mono text-lg font-bold text-primary">{datePreview}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground uppercase mb-1">Time</div>
                    <div className="font-mono text-lg font-bold text-primary">{timePreview}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="barcode" className="space-y-4"><Card><CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-2"><Barcode className="h-4 w-4 text-primary" /> Barcode Configuration</CardTitle></CardHeader><CardContent className="space-y-4"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-xs font-medium">Barcode Format</Label><Select value={barcodeFormat} onValueChange={setBarcodeFormat}><SelectTrigger className="h-7"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="code128">Code 128</SelectItem><SelectItem value="code39">Code 39</SelectItem><SelectItem value="ean13">EAN-13</SelectItem><SelectItem value="qr">QR Code</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label className="text-xs font-medium">Length</Label><Input type="number" value={barcodeLength} onChange={(e) => setBarcodeLength(e.target.value)} className="h-8" /></div><div className="space-y-2"><Label className="text-xs font-medium">Prefix</Label><Input value={barcodePrefix} onChange={(e) => setBarcodePrefix(e.target.value)} className="h-8" /></div><div className="space-y-2"><Label className="text-xs font-medium">Separator</Label><Input value={barcodeSep} onChange={(e) => setBarcodeSep(e.target.value)} className="h-8" /></div><div className="space-y-2"><Label className="text-xs font-medium">Start Number</Label><Input type="number" value={barcodeStart} onChange={(e) => setBarcodeStart(e.target.value)} className="h-8" /></div></div><Separator /><div className="p-4 rounded-lg bg-muted/50"><Label className="text-xs font-medium text-muted-foreground">Preview</Label><div className="mt-2 font-mono text-lg font-bold text-primary">{barcodePreview}</div></div></CardContent></Card></TabsContent>
        <TabsContent value="visit" className="space-y-4"><Card><CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-2"><Hash className="h-4 w-4 text-primary" /> Visit Number Configuration</CardTitle></CardHeader><CardContent className="space-y-4"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-xs font-medium">Format</Label><Select value={visitFormat} onValueChange={setVisitFormat}><SelectTrigger className="h-7"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="sequential">Sequential</SelectItem><SelectItem value="date_based">Date Based</SelectItem><SelectItem value="hospital_date">Hospital + Date</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label className="text-xs font-medium">Length</Label><Input type="number" value={visitLength} onChange={(e) => setVisitLength(e.target.value)} className="h-8" /></div><div className="space-y-2"><Label className="text-xs font-medium">Prefix</Label><Input value={visitPrefix} onChange={(e) => setVisitPrefix(e.target.value)} className="h-8" /></div><div className="space-y-2"><Label className="text-xs font-medium">Separator</Label><Input value={visitSep} onChange={(e) => setVisitSep(e.target.value)} className="h-8" /></div></div><Separator /><div className="p-4 rounded-lg bg-muted/50"><Label className="text-xs font-medium text-muted-foreground">Preview</Label><div className="mt-2 font-mono text-lg font-bold text-primary">{visitPreview}</div></div></CardContent></Card></TabsContent>
        <TabsContent value="mrn" className="space-y-4"><Card><CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> MRN Number Configuration</CardTitle><CardDescription className="text-xs">Configure how Medical Record Numbers are generated across the application</CardDescription></CardHeader><CardContent className="space-y-4"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-xs font-medium">Format</Label><Select value={mrnFormat} onValueChange={setMrnFormat}><SelectTrigger className="h-7"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="sequential">Sequential</SelectItem><SelectItem value="date_based">Date Based</SelectItem><SelectItem value="hospital_date">Hospital + Date</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label className="text-xs font-medium">Length</Label><Input type="number" value={mrnLength} onChange={(e) => setMrnLength(e.target.value)} className="h-8" /></div><div className="space-y-2"><Label className="text-xs font-medium">Prefix</Label><Input value={mrnPrefix} onChange={(e) => setMrnPrefix(e.target.value)} className="h-8" /></div><div className="space-y-2"><Label className="text-xs font-medium">Separator</Label><Input value={mrnSep} onChange={(e) => setMrnSep(e.target.value)} className="h-8" /></div><div className="space-y-2"><Label className="text-xs font-medium">Start Number</Label><Input type="number" value={mrnStart} onChange={(e) => setMrnStart(e.target.value)} className="h-8" /></div></div><Separator /><div className="p-4 rounded-lg bg-muted/50"><Label className="text-xs font-medium text-muted-foreground">Preview</Label><div className="mt-2 font-mono text-lg font-bold text-primary">{mrnPreviewValue}</div></div></CardContent></Card></TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;
