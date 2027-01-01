import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

window.FitNativeData = {
  async exportBackup(json) {
    const name = "Fit1-backup-" + new Date().toISOString().slice(0,10) + ".json";
    const saved = await Filesystem.writeFile({
      path: name,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8
    });
    await Share.share({
      title: "Fit.1 data backup",
      text: "Fit.1 backup file. Keep it somewhere safe.",
      url: saved.uri,
      dialogTitle: "Save your Fit.1 backup"
    });
  }
};
