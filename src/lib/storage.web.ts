// Browsers have localStorage already. It is missing only while Expo pre-renders pages.
export const storage = typeof localStorage === 'undefined' ? undefined : localStorage;
