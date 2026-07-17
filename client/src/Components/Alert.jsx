import Swal from "sweetalert2";

const Alert = ({
  type = "info",
  message = "",
  title = undefined,
  confirmButtonText,
  cancelButtonText,
  showCancelButton,
  timer,
  customStyle,
  showConfirmButton,
  onConfirm = () => {},
  onCancel = () => {},
  isPending = false,
}) => {
  const showAlert = () => {
    const config = {
      icon: type === "pending" ? "info" : type,
      title: title || type,
      text: message,
      confirmButtonText: confirmButtonText || "OK",
      cancelButtonText,
      showCancelButton,
      customClass: customStyle,
      timer,
      showConfirmButton: isPending ? false : showConfirmButton,
      allowOutsideClick: !isPending,
      didOpen: isPending ? () => Swal.showLoading() : null,
    };

    Swal.fire(config).then((result) => {
      if (result.isConfirmed) onConfirm();
      if (result.isDismissed) onCancel();
    });
  };

  showAlert();

  return null;
};

export default Alert;
