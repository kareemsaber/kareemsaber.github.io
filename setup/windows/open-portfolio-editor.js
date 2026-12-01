var shell = new ActiveXObject("WScript.Shell");
var files = new ActiveXObject("Scripting.FileSystemObject");
var folder = files.GetParentFolderName(WScript.ScriptFullName);
var launcher = files.BuildPath(folder, "launch-portfolio-editor.cjs");
var log = files.BuildPath(folder, "portfolio-launcher.log");

try {
  var node = WScript.Arguments.Item(0);
  var result = shell.Run('"' + node + '" "' + launcher + '"', 0, true);
  if (result !== 0) throw new Error("The portfolio editor could not start.");
  var stream = files.OpenTextFile(files.BuildPath(folder, "portfolio-editor-url.txt"), 1);
  var url;
  try { url = stream.ReadAll(); } finally { stream.Close(); }
  if (!/^http:\/\/127\.0\.0\.1:[0-9]+\/__owner\/$/.test(url)) throw new Error("The editor URL is invalid.");
  if (shell.Environment("PROCESS").Item("PORTFOLIO_SHORTCUT_VERIFY") !== "1") {
    shell.Run(url, 1, false);
  }
} catch (error) {
  if (shell.Environment("PROCESS").Item("PORTFOLIO_SHORTCUT_VERIFY") === "1") {
    WScript.Echo(error.message + "\nStartup log: " + log);
  } else {
    shell.Popup(error.message + "\n\nStartup log:\n" + log, 15, "Edit Portfolio", 16);
  }
  WScript.Quit(1);
}
