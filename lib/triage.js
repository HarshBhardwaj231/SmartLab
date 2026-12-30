// Suggests a category and priority from the words in a complaint
export function triage(t) {
  let category = "Hardware";
  if (/internet|wi-?fi|network|\blan\b|ethernet/i.test(t)) category = "Network";
  else if (/power|electric|\bups\b/i.test(t)) category = "Power";
  else if (/blue ?screen|crash|freez|hang|slow|virus|software|install|windows|chrome|browser|\bapps?\b|vs ?code|editor|compiler|python|java|office|excel|\bword\b|driver|update|licen[cs]e|password|log ?in/i.test(t))
    category = "Software";
  let priority = "Medium";
  if (/smoke|burn|fire|shock|not starting|won.?t (start|turn)/i.test(t)) priority = "Critical";
  else if (/blue ?screen|no display|crash|freez|overheat/i.test(t)) priority = "High";
  else if (/keyboard|mouse|cable|dust/i.test(t)) priority = "Low";
  return { category, priority };
}
