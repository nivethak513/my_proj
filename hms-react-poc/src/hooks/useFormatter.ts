import { useSettings } from "@/hooks/useSettings";
import { format, parseISO } from "date-fns";

export const useFormatter = () => {
    const { data: settings = [] } = useSettings();

    const getSetting = (key: string, fallback: string) =>
        settings.find(s => s.key === key)?.value ?? fallback;

    const dateFormat = getSetting("date_format", "dd/MM/yyyy");
    const timeFormat = getSetting("time_format", "HH:mm");

    // date-fns uses lowercase 'dd' and 'yyyy'
    const convertedDateFormat = dateFormat
        .replace("DD", "dd")
        .replace("YYYY", "yyyy");

    const formatDate = (date: string | Date | null | undefined) => {
        if (!date) return "-";
        try {
            const dateObj = typeof date === "string" ? parseISO(date) : date;
            return format(dateObj, convertedDateFormat);
        } catch (e) {
            return "-";
        }
    };

    const formatDateTime = (date: string | Date | null | undefined) => {
        if (!date) return "-";
        try {
            const dateObj = typeof date === "string" ? parseISO(date) : date;
            return format(dateObj, `${convertedDateFormat} ${timeFormat}`);
        } catch (e) {
            return "-";
        }
    };

    const formatTime = (date: string | Date | null | undefined) => {
        if (!date) return "-";
        try {
            const dateObj = typeof date === "string" ? parseISO(date) : date;
            return format(dateObj, timeFormat);
        } catch (e) {
            return "-";
        }
    };

    return {
        formatDate,
        formatDateTime,
        formatTime,
        dateFormat: convertedDateFormat,
        timeFormat
    };
};
