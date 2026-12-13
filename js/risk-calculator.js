const Risk = {
  positionSize(entry, stop, maxRisk, capital) {
    if (![entry,stop,maxRisk,capital].every(Number.isFinite) || entry<=stop || maxRisk<=0) return null;
    const shares=Math.min(Math.floor(maxRisk/(entry-stop)),Math.floor(capital/entry));
    return {shares,risk:shares*(entry-stop),capital:shares*entry};
  }
};