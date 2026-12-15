
type SessionTokens = {
  access: string;
  refresh: string;
};

let tokens: SessionTokens | null = null;
let sessionVersion = 0;

let expiredHandler: (() => void) | null = null;

export const setTokens = (newTokens: SessionTokens) => {
  sessionVersion++;
  tokens = newTokens;
};

export const getTokens = () => tokens;

export const getSessionVersion = () => sessionVersion;

export const updateAccessToken = (
  access: string,
  version: number,
) => {
  if (tokens && version === sessionVersion) {
    tokens = {...tokens, access};
  }
};

export const clearTokens = () => {
  sessionVersion++;
  tokens = null;
};

export const setSessionExpiredHandler = (
  handler: (() => void) | null,
) => {
  expiredHandler = handler;
};

export const expireSession = (version: number) => {
  if (version !== sessionVersion) {
    return;
  }

  clearTokens();
  expiredHandler?.();
};
