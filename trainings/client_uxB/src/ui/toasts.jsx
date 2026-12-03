import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Toast, ToastContainer } from "react-bootstrap";
import { toastDelay } from "./toast-delay.js";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const show = useCallback(({ message, variant }) => {
    const id = crypto.randomUUID();
    setItems((current) => current.concat({ id, message, variant: variant === "danger" ? "danger" : "success" }));
  }, []);

  const hide = useCallback((id) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer position="top-center" className="uxb-toasts position-fixed p-3">
        {items.map((item) => (
          <Toast
            key={item.id}
            autohide
            delay={toastDelay(item.variant)}
            onClose={() => hide(item.id)}
            role={item.variant === "danger" ? "alert" : "status"}
            className={item.variant === "danger" ? "border-danger" : "border-success"}
          >
            <Toast.Body>{item.message}</Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
}

export function useToasts() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToasts must be used inside ToastProvider.");
  return value;
}
