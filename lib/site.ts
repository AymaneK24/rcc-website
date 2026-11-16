export const SITE_URL = "https://rootcauseconsole.online";
export const REPO = "AymaneK24/SRE-AI-Agent";
export const REPO_URL = `https://github.com/${REPO}`;
export const docs = (path: string) => `${REPO_URL}/blob/main/${path}`;
export const INSTALL_ONE_LINER = "sh deploy/setup-env.sh && docker compose up -d --build";
