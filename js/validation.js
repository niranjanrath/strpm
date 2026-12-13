/* JSON parsing and lightweight schema validation. */
const Validator = (() => {
  const requiredText = ["ticker", "company"];
  const allowedCatalysts = ["earnings", "news", "analyst", "sector", "none"];
  const allowedDecision = ["buy", "wait", "avoid"];
  const numericFields = ["price","vwap","ema9","ema20","rsi","rvol","support","resistance"];
  function parse(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error("Invalid JSON: " + e.message); }
    if (Array.isArray(data)) return data.map(validate);
    return [validate(data)];
  }
  function validate(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Each import must be a JSON object.");
    const errors = [];
    requiredText.forEach(k => { if (typeof data[k] !== "string" || !data[k].trim()) errors.push(k + " must be a non-empty string"); });
    if (data.catalyst_type && !allowedCatalysts.includes(data.catalyst_type)) errors.push("catalyst_type must be earnings, news, analyst, sector or none");
    numericFields.forEach(k => {
      if (data[k] !== undefined && data[k] !== null && (typeof data[k] !== "number" || !Number.isFinite(data[k]))) errors.push(k + " must be a number or null");
    });
    if (data.sources !== undefined && !Array.isArray(data.sources)) errors.push("sources must be an array");
    if (data.plan !== undefined && data.plan !== null && typeof data.plan !== "object") errors.push("plan must be an object or null");
    if (data.suggested_decision?.value && !allowedDecision.includes(String(data.suggested_decision.value).toLowerCase())) errors.push("suggested_decision.value must be buy, wait or avoid");
    if (errors.length) throw new Error("JSON validation failed:\\n• " + errors.join("\\n• "));
    const ticker = data.ticker.trim().toUpperCase();
    return {
      schema_version: data.schema_version || "1.0",
      ...data,
      ticker,
      company: data.company.trim(),
      importedAt: new Date().toISOString(),
      dataTimestamp: data.data_as_of || null,
      raw: data
    };
  }
  return { parse, validate };
})();