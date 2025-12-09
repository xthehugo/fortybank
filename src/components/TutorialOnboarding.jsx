import { driver } from "driver.js";
import "driver.js/dist/driver.css";

// Clave para localStorage
const TUTORIAL_KEY = "fortybank_tutorial_completed";

export const iniciarTutorial = () => {
  const driverObj = driver({
    showProgress: true,
    progressText: "{{current}} de {{total}}",
    nextBtnText: "Siguiente →",
    prevBtnText: "← Anterior",
    doneBtnText: "¡Entendido!",
    popoverClass: "fortybank-tutorial-popover",
    smoothScroll: true,
    allowClose: true,
    overlayClickNext: false,
    stagePadding: 8,
    disableActiveInteraction: false,
    onHighlighted: (element) => {
      // Remover blur de todos los elementos
      document.querySelectorAll('.tutorial-blur').forEach(el => {
        el.classList.remove('tutorial-blur');
      });
      
      // Obtener el elemento resaltado actual
      const highlightedElement = element?.element || document.querySelector('.driver-active-element, .driver-highlighted-element');
      
      // Función para verificar si un elemento es el resaltado o está dentro de él
      const isHighlightedOrChild = (el) => {
        if (!highlightedElement) return false;
        return el === highlightedElement || highlightedElement.contains(el) || el.contains(highlightedElement);
      };
      
      // Aplicar blur a TODOS los elementos principales del dashboard
      document.querySelectorAll('.dashboard > *, .saldos-container > *, .tabs > *, .user-info > *, .tab-content > *').forEach(el => {
        if (!isHighlightedOrChild(el) && 
            !el.classList.contains('driver-popover') &&
            !el.closest('.driver-popover')) {
          el.classList.add('tutorial-blur');
        }
      });
    },
    onDestroyStarted: () => {
      localStorage.setItem(TUTORIAL_KEY, "true");
      // Limpiar todos los blur al cerrar
      document.querySelectorAll('.tutorial-blur').forEach(el => {
        el.classList.remove('tutorial-blur');
      });
      driverObj.destroy();
    },
    steps: [
      {
        popover: {
          title: "¡Bienvenido a FortyBank!",
          description: "Te daremos un recorrido rápido por tu banca digital. Solo tomará unos segundos. Puedes cerrar este tutorial en cualquier momento.",
          side: "center"
        }
      },
      {
        element: ".dashboard-header",
        popover: {
          title: "Panel Principal",
          description: "Este es el panel de control de tu banca. Aquí verás tu nombre y las notificaciones importantes.",
          side: "bottom",
          align: "start"
        }
      },
      {
        element: ".help-button",
        popover: {
          title: "Botón de Ayuda",
          description: "Si necesitas ver este tutorial nuevamente, haz clic en este botón en cualquier momento.",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".notif-icon",
        popover: {
          title: "Notificaciones",
          description: "Aquí recibirás alertas cuando alguien te transfiera dinero o cuando se realicen movimientos importantes en tu cuenta.",
          side: "left",
          align: "start"
        }
      },
      {
        element: ".saldos-container",
        popover: {
          title: "Panel de Saldos",
          description: "En estas tarjetas verás toda tu información importante: saldo en PEN, saldo en USD, número de cuenta y código Yape.",
          side: "top",
          align: "center"
        }
      },
      {
        element: ".saldo-card:nth-child(1)",
        popover: {
          title: "Saldo Disponible",
          description: "Tu saldo actual en Soles (PEN). Este monto se actualiza automáticamente con cada operación.",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".saldo-card:nth-child(2)",
        popover: {
          title: "Saldo en USD",
          description: "Tu saldo convertido a Dólares Americanos (USD). Se actualiza automáticamente según el tipo de cambio actual.",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".saldo-card:nth-child(3)",
        popover: {
          title: "Número de Cuenta",
          description: "Tu número de cuenta único. Compártelo para recibir transferencias bancarias tradicionales.",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".saldo-card:nth-child(4)",
        popover: {
          title: "Código Yape",
          description: "Tu código personal para recibir transferencias rápidas. Es más corto y fácil de compartir que el número de cuenta.",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".tabs",
        popover: {
          title: "Menú de Operaciones",
          description: "Usa estas pestañas para realizar diferentes operaciones bancarias. Veamos cada una...",
          side: "top",
          align: "center"
        }
      },
      {
        element: ".tabs button:nth-child(1)",
        popover: {
          title: "Ver Saldo",
          description: "Consulta los detalles completos de tu cuenta: saldo, tipo de cuenta y toda tu información.",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".tabs button:nth-child(2)",
        popover: {
          title: "Depositar",
          description: "Agrega dinero a tu cuenta en PEN o USD. Puedes incluir una descripción para cada depósito.",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".tabs button:nth-child(3)",
        popover: {
          title: "Retirar",
          description: "Retira dinero cuando lo necesites. El sistema verificará automáticamente que tengas saldo suficiente.",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".tabs button:nth-child(4)",
        popover: {
          title: "Transferir",
          description: "Envía dinero a otras cuentas usando número de cuenta o código Yape. ¡Las transferencias son instantáneas!",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".tabs button:nth-child(5)",
        popover: {
          title: "Pagar Servicios",
          description: "Paga tus servicios básicos como luz, agua e internet de forma rápida y segura.",
          side: "bottom",
          align: "center"
        }
      },
      {
        element: ".tabs button:nth-child(6)",
        popover: {
          title: "Mis Movimientos",
          description: "Consulta el historial completo de todas tus transacciones: depósitos, retiros, transferencias y pagos.",
          side: "bottom",
          align: "center"
        }
      },
      {
        popover: {
          title: "¡Perfecto! Ya estás listo",
          description: "Ahora conoces todas las funciones de tu banca digital. ¡Comienza a usar FortyBank con confianza! Recuerda: puedes ver este tutorial nuevamente haciendo clic en el botón '?' en cualquier momento.",
          side: "center"
        }
      }
    ]
  });

  driverObj.drive();
};

// Verificar si el tutorial ya fue completado
export const shouldShowTutorial = () => {
  return !localStorage.getItem(TUTORIAL_KEY);
};

// Permitir reiniciar el tutorial manualmente
export const resetTutorial = () => {
  localStorage.removeItem(TUTORIAL_KEY);
  iniciarTutorial();
};
