import { Button } from "react-bootstrap";
import { useAuth } from "../auth/use-auth.js";
import { formatDuration } from "./format-duration.js";
import { useI18n } from "../i18n.jsx";
import { AppNavbar } from "../ui/navbar.jsx";
import { AsyncRegion } from "../ui/async-region.jsx";
import { ReloadButton } from "../ui/reload-button.jsx";
import { CrashPanel } from "./crash-panel.jsx";
import { useLogList } from "./use-log-list.js";

function stamp(iso, locale) {
  return new Date(iso).toLocaleString(locale);
}

function Rows({ items, locale, renderExtra }) {
  if (items.length === 0) return null;
  return items.map((item) => (
    <article key={item.id} className="border-top py-2">
      <p className="mb-1">
        {stamp(item.at, locale)} · {item.username} · {item.name}
      </p>
      {renderExtra(item)}
    </article>
  ));
}

export function View({ onBack }) {
  const { session } = useAuth();
  const { locale, t } = useI18n();
  const { state, data, error, handlerMap } = useLogList();
  const items = data && data.itemList ? data.itemList : [];
  const summary = data && data.summary;
  const errors = items.filter((item) => item.kind === "error");
  const measures = items.filter((item) => item.kind === "measure");
  const role = session.user.role;
  const roleKey = role === "admin" || role === "trainer" ? "role." + role : "role.member";
  const identity = (
    <div>
      {session.user.name}
      <span> · {t(roleKey)}</span>
    </div>
  );
  const toolbar = (
    <>
      <Button type="button" variant="outline-secondary" onClick={onBack}>
        {t("logs.back")}
      </Button>
      <ReloadButton state={state} hasData={data != null} onReload={() => handlerMap.reload()} />
    </>
  );

  return (
    <>
      <AppNavbar identity={identity} toolbar={toolbar} />
      <main className="uxb-page">
        <div className="container uxb-shell py-3">
          <CrashPanel onLogged={() => handlerMap.reload()} />
          <AsyncRegion
            state={state}
            data={data}
            error={error}
            pendingLabel={t("logs.loading")}
            onReload={handlerMap.reload}
          >
            <h2 className="h5 mt-3">{t("logs.summary")}</h2>
            {summary == null ? null : summary.count === 0 ? (
              <p>{t("logs.emptyMeasure")}</p>
            ) : (
              <p>
                {t("logs.count")}: {summary.count}
                {" · "}
                {t("logs.last")}: {formatDuration(summary.lastDurationMs, locale)}
                {" · "}
                {t("logs.median")}: {formatDuration(summary.medianDurationMs, locale)}
              </p>
            )}
            <h2 className="h5">{t("logs.errors")}</h2>
            {errors.length === 0 ? <p>{t("logs.emptyErrors")}</p> : null}
            <Rows
              items={errors}
              locale={locale}
              renderExtra={(item) => (
                <>
                  {item.message ? <p className="mb-1">{item.message}</p> : null}
                  {item.stack ? (
                    <details>
                      <summary>{t("logs.stack")}</summary>
                      <pre className="mb-0">{item.stack}</pre>
                    </details>
                  ) : null}
                </>
              )}
            />
            <h2 className="h5 mt-3">{t("logs.measures")}</h2>
            {measures.length === 0 ? <p>{t("logs.emptyMeasures")}</p> : null}
            <Rows
              items={measures}
              locale={locale}
              renderExtra={(item) => <p className="mb-0">{formatDuration(item.durationMs, locale)}</p>}
            />
          </AsyncRegion>
        </div>
      </main>
    </>
  );
}
