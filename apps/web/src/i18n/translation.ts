import { useTranslation } from "react-i18next";

export function useEnumLabel() {
  const { t } = useTranslation();
  return (value?: string | null) => value ? t(`enums.${value}`, { defaultValue: value }) : "-";
}
