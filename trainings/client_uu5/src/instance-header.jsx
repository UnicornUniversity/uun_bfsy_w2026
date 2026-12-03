import { useEffect } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { instance } from "./instance.js";

export function InstanceHeader({ subtitle }) {
  useEffect(() => {
    document.title = instance.name + " – " + subtitle;
  }, [subtitle]);

  return (
    <Uu5Elements.InfoItem icon={instance.icon} title={instance.name} subtitle={subtitle} direction="vertical" />
  );
}
