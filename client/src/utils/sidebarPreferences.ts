const PINS_KEY = 'pinky-ponky-sidebar-pins';
const HIDDEN_KEY = 'pinky-ponky-sidebar-hidden';
const PEOPLE_FILTER_KEY = 'pinky-ponky-sidebar-people-filter';

export type SidebarPeopleFilter = 'all' | 'recent' | 'groups';

const readIds = (key: string): string[] => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
};

const writeIds = (key: string, ids: string[]) => {
  localStorage.setItem(key, JSON.stringify(ids));
};

export const getPinnedUserIds = (): string[] => readIds(PINS_KEY);

export const getHiddenUserIds = (): string[] => readIds(HIDDEN_KEY);

export const pinUser = (userId: string) => {
  const pins = getPinnedUserIds().filter((id) => id !== userId);
  pins.unshift(userId);
  writeIds(PINS_KEY, pins);
  const hidden = getHiddenUserIds().filter((id) => id !== userId);
  writeIds(HIDDEN_KEY, hidden);
};

export const unpinUser = (userId: string) => {
  writeIds(
    PINS_KEY,
    getPinnedUserIds().filter((id) => id !== userId),
  );
};

export const hideUserFromSidebar = (userId: string) => {
  const hidden = getHiddenUserIds().filter((id) => id !== userId);
  hidden.push(userId);
  writeIds(HIDDEN_KEY, hidden);
  unpinUser(userId);
};

export const showUserInSidebar = (userId: string) => {
  writeIds(
    HIDDEN_KEY,
    getHiddenUserIds().filter((id) => id !== userId),
  );
};

export const getSidebarPeopleFilter = (): SidebarPeopleFilter => {
  try {
    const value = localStorage.getItem(PEOPLE_FILTER_KEY);
    if (value === 'recent' || value === 'groups') return value;
    return 'all';
  } catch {
    return 'all';
  }
};

export const setSidebarPeopleFilter = (filter: SidebarPeopleFilter) => {
  localStorage.setItem(PEOPLE_FILTER_KEY, filter);
};