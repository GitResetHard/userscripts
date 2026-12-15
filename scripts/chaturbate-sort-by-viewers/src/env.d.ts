/** ScriptCat: resolves once an `@early-start` script's full GM API is ready. Absent elsewhere. */
declare const CAT_scriptLoaded: (() => Promise<void>) | undefined;
