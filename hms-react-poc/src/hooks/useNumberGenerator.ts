import { useSettings } from "@/hooks/useSettings";

export interface NumberConfig {
  prefix: string;
  separator: string;
  length: number;
  startNumber: number;
  format: string;
}

export interface BarcodeConfig extends NumberConfig {
  barcodeFormat: string;
}

export const useNumberGenerator = () => {
  const { data: settings = [] } = useSettings();

  const getSetting = (key: string, fallback: string) =>
    settings.find((s) => s.key === key)?.value ?? fallback;

  // ── Barcode Configuration ──
  const barcodeConfig: BarcodeConfig = {
    barcodeFormat: getSetting("barcode_format", "code128"),
    prefix: getSetting("barcode_prefix", "P"),
    separator: getSetting("barcode_separator", "-"),
    length: parseInt(getSetting("barcode_length", "6")) || 6,
    startNumber: parseInt(getSetting("barcode_start", "1")) || 1,
    format: getSetting("barcode_format", "code128"),
  };

  // ── Visit Number Configuration ──
  const visitConfig: NumberConfig = {
    prefix: getSetting("visit_prefix", "V"),
    separator: getSetting("visit_separator", "-"),
    length: parseInt(getSetting("visit_length", "8")) || 8,
    startNumber: 1,
    format: getSetting("visit_format", "date_based"),
  };

  // ── MRN Number Configuration ──
  const mrnConfig: NumberConfig = {
    prefix: getSetting("mrn_prefix", "MRN"),
    separator: getSetting("mrn_separator", "-"),
    length: parseInt(getSetting("mrn_length", "6")) || 6,
    startNumber: parseInt(getSetting("mrn_start", "1")) || 1,
    format: getSetting("mrn_format", "date_based"),
  };

  /**
   * Generate an MRN number based on settings.
   * @param sequenceNumber - The next sequence number (e.g. patients.length + 1)
   */
  const generateMRN = (sequenceNumber: number): string => {
    const seq = Math.max(sequenceNumber, mrnConfig.startNumber);
    const paddedSeq = String(seq).padStart(mrnConfig.length, "0");

    switch (mrnConfig.format) {
      case "sequential":
        return `${mrnConfig.prefix}${mrnConfig.separator}${paddedSeq}`;
      case "date_based":
        return `${mrnConfig.prefix}${mrnConfig.separator}${new Date().getFullYear()}${mrnConfig.separator}${paddedSeq}`;
      case "hospital_date":
        return `${mrnConfig.prefix}${mrnConfig.separator}${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}${mrnConfig.separator}${paddedSeq}`;
      default:
        return `${mrnConfig.prefix}${mrnConfig.separator}${new Date().getFullYear()}${mrnConfig.separator}${paddedSeq}`;
    }
  };

  /**
   * Generate a visit number based on settings.
   * @param sequenceNumber - The next sequence number (e.g. visits.length + 1)
   */
  const generateVisitNumber = (sequenceNumber: number): string => {
    const paddedSeq = String(sequenceNumber).padStart(visitConfig.length, "0");

    switch (visitConfig.format) {
      case "sequential":
        return `${visitConfig.prefix}${visitConfig.separator}${paddedSeq}`;
      case "date_based":
        return `${visitConfig.prefix}${visitConfig.separator}${new Date().getFullYear()}${visitConfig.separator}${paddedSeq}`;
      case "hospital_date":
        return `${visitConfig.prefix}${visitConfig.separator}${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}${visitConfig.separator}${paddedSeq}`;
      default:
        return `${visitConfig.prefix}${visitConfig.separator}${new Date().getFullYear()}${visitConfig.separator}${paddedSeq}`;
    }
  };

  /**
   * Generate a barcode value for a given raw identifier (e.g. MRN).
   * Uses barcode prefix/separator/length settings.
   * @param sequenceNumber - The next sequence number
   */
  const generateBarcodeValue = (sequenceNumber: number): string => {
    const seq = Math.max(sequenceNumber, barcodeConfig.startNumber);
    return `${barcodeConfig.prefix}${barcodeConfig.separator}${String(seq).padStart(barcodeConfig.length, "0")}`;
  };

  /**
   * Get the ZPL/TSPL barcode type string from the configured barcode format.
   */
  const getBarcodeTypeForZPL = (): string => {
    switch (barcodeConfig.barcodeFormat) {
      case "code128":
        return "128";
      case "code39":
        return "39";
      case "ean13":
        return "EAN13";
      case "qr":
        return "QR";
      default:
        return "128";
    }
  };

  /**
   * Get ZPL barcode command prefix based on barcode format.
   */
  const getZPLBarcodeCommand = (): string => {
    switch (barcodeConfig.barcodeFormat) {
      case "code128":
        return "BCN";
      case "code39":
        return "B3N";
      case "ean13":
        return "BEN";
      case "qr":
        return "BQN";
      default:
        return "BCN";
    }
  };

  /**
   * Preview string for MRN config.
   */
  const mrnPreview = (() => {
    const paddedSeq = String(mrnConfig.startNumber).padStart(mrnConfig.length, "0");
    switch (mrnConfig.format) {
      case "sequential":
        return `${mrnConfig.prefix}${mrnConfig.separator}${paddedSeq}`;
      case "date_based":
        return `${mrnConfig.prefix}${mrnConfig.separator}${new Date().getFullYear()}${mrnConfig.separator}${paddedSeq}`;
      case "hospital_date":
        return `${mrnConfig.prefix}${mrnConfig.separator}${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}${mrnConfig.separator}${paddedSeq}`;
      default:
        return `${mrnConfig.prefix}${mrnConfig.separator}${new Date().getFullYear()}${mrnConfig.separator}${paddedSeq}`;
    }
  })();

  return {
    barcodeConfig,
    visitConfig,
    mrnConfig,
    generateMRN,
    generateVisitNumber,
    generateBarcodeValue,
    getBarcodeTypeForZPL,
    getZPLBarcodeCommand,
    mrnPreview,
    settingsLoaded: settings.length > 0,
  };
};
