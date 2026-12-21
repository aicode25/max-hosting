const menuButton = document.querySelector(".menu-button");
const nav = document.querySelector(".nav");

menuButton?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

document.querySelectorAll(".nav a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

const modal = document.querySelector(".modal");
const modalTitle = document.querySelector("#modal-title");

document.querySelectorAll(".plan-button").forEach((button) => {
  button.addEventListener("click", () => {
    modalTitle.textContent = `${button.dataset.plan} প্যাকেজ`;
    modal.hidden = false;
  });
});

function closeModal() {
  modal.hidden = true;
}

document.querySelector(".modal-close").addEventListener("click", closeModal);
document.querySelector(".modal-confirm").addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});
