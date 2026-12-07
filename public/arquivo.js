const currencies = {
	real: {
		locale: "pt-BR",
		currency: "BRL",
		symbol: "R$",
		name: "Real Brasileiro",
		image: "./assets/brl.svg",
	},
	dolar: {
		locale: "en-US",
		currency: "USD",
		symbol: "US$",
		name: "Dólar Americano",
		image: "./assets/usd.svg",
	},
	euro: {
		locale: "de-DE",
		symbol: "€",
		currency: "EUR",
		name: "Euro",
		image: "./assets/eur.svg",
	},
	bitcoin: {
		locale: "en-US",
		symbol: "₿",
		currency: "BTC",
		name: "Bitcoin",
		image: "./assets/btc.svg",
	},
	yuan: {
		locale: "zh-CN",
		symbol: "¥",
		currency: "CNY",
		name: "Yuan",
		image: "./assets/cny.svg",
	},
	libra: {
		locale: "en-GB",
		symbol: "£",
		currency: "GBP",
		name: "Libra Esterlina",
		image: "./assets/gbp.svg",
	},
	iene: {
		locale: "ja-JP",
		symbol: "¥",
		currency: "JPY",
		name: "Iene Japonês",
		image: "./assets/jpy.svg",
	},
};

const converterForm = document.querySelector(".converter-form");
const currencyFromSelect = document.querySelector(".currency-from");
const currencyToSelect = document.querySelector(".currency-to");
const amountInput = document.querySelector(".input-convertor");
const errorMessage = document.querySelector(".error-message");
const invertButton = document.querySelector(".invert-button");
const convertButton = document.querySelector(".convert-button");
const adicionarValorButtons = document.querySelectorAll(".adicionar-valor");
const limparValorButton = document.querySelector(".limpar-valor");

const elementoVariacao = document.querySelector(".moeda-variacao");
const elementoLimites = document.querySelector(".moeda-limites");

let meuGraficoInstancia = null;
let periodoSelecionado = "7";

limparValorButton.addEventListener("click", () => {
	amountInput.value = "";
	clearError();
	document.querySelector(".valor-converter").textContent = "R$ 0,00";
	document.querySelector(".valor-convertido").textContent = "US$ 0,00";
	elementoVariacao.textContent = "";
	elementoLimites.textContent = "";
});

function showError(message) {
	errorMessage.textContent = message;
	amountInput.classList.add("input-error");
}

function clearError() {
	errorMessage.textContent = "";
	amountInput.classList.remove("input-error");
}

async function convertValues(showValidation = true) {
	const inputConvertorValue = Number(amountInput.value);

	if (Number.isNaN(inputConvertorValue) || inputConvertorValue <= 0) {
		if (showValidation) showError("Por favor, insira um valor maior que zero.");
		return;
	}

	clearError();

	const deMoeda = currencyFromSelect.value;
	const paraMoeda = currencyToSelect.value;

	if (showValidation && convertButton) {
		convertButton.disabled = true;
		convertButton.textContent = "Convertendo...";
	}

	try {
		const response = await fetch(
			`/converter?valor=${inputConvertorValue}&de=${deMoeda}&para=${paraMoeda}`,
		);
		const data = await response.json();

		if (data.erro) {
			if (showValidation) showError(data.erro);
			return;
		}

		document.querySelector(".valor-converter").textContent = data.valorOriginal;
		document.querySelector(".valor-convertido").textContent = data.resultado;

		if (deMoeda === "real" && paraMoeda === "real") {
			elementoVariacao.textContent = "";
			elementoLimites.textContent = "";
		} else {
			const varNumero = Number(data.variacao);
			const varFormatada = `${varNumero.toFixed(2)}%`;

			elementoVariacao.classList.remove("alta", "baixa");

			if (varNumero > 0) {
				elementoVariacao.textContent = `▲ ${varFormatada} hoje`;
				elementoVariacao.classList.add("alta");
			} else if (varNumero < 0) {
				elementoVariacao.textContent = `▼ ${varFormatada} hoje`;
				elementoVariacao.classList.add("baixa");
			} else {
				elementoVariacao.textContent = `0.00% hoje`;
			}

			if (elementoLimites) {
				const moedaAlvo = deMoeda === "real" ? paraMoeda : deMoeda;
				const confMoeda = currencies[moedaAlvo];

				const isValorMuitoPequeno = Number(data.minima) < 1;
				const casasDecimais =
					confMoeda.currency === "BTC" ? 6 : isValorMuitoPequeno ? 4 : 2;
				const maximoText = Number(data.maxima).toFixed(casasDecimais);
				const minimoText = Number(data.minima).toFixed(casasDecimais);

				const simboloExibicao =
					data.simboloLimite ||
					(paraMoeda === "real" ? currencies.real.symbol : confMoeda.symbol);

				elementoLimites.textContent = `Mín: ${simboloExibicao} ${minimoText} | Máx: ${simboloExibicao} ${maximoText}`;
			}
		}
	} catch (error) {
		console.error("Erro ao conectar com o servidor local:", error);
		if (showValidation) showError("Erro de conexão com o servidor.");
	} finally {
		if (showValidation && convertButton) {
			convertButton.disabled = false;
			convertButton.textContent = "Converter";
		}
	}
}

async function atualizarGrafico() {
	const moedaParaHistorico =
		currencyFromSelect.value === "real"
			? currencyToSelect.value
			: currencyFromSelect.value;
	const container = document.querySelector(".grafico-container");

	if (
		currencyFromSelect.value === "real" &&
		currencyToSelect.value === "real"
	) {
		container.style.display = "none";
		return;
	}
	container.style.display = "flex";

	try {
		const response = await fetch(
			`/historico?moeda=${moedaParaHistorico}&dias=${periodoSelecionado}`,
		);
		const dados = await response.json();

		if (dados.erro) {
			console.warn(dados.erro);
			return;
		}

		const rotulosDatas = dados.map((item) => item.data);
		const valoresPrecos = dados.map((item) => item.preco);

		const ctx = document.getElementById("canvasGrafico").getContext("2d");

		if (meuGraficoInstancia) {
			meuGraficoInstancia.destroy();
		}

		meuGraficoInstancia = new Chart(ctx, {
			type: "line",
			data: {
				labels: rotulosDatas,
				datasets: [
					{
						label: `Preço em Real (${currencies[moedaParaHistorico].currency})`,
						data: valoresPrecos,
						borderColor: "#38bdf8",
						backgroundColor: "rgba(56, 189, 248, 0.1)",
						borderWidth: 3,
						tension: 0.3,
						pointBackgroundColor: "#4ade80",
						pointRadius: 4,
					},
				],
			},
			options: {
				responsive: true,
				plugins: {
					legend: { display: false },
				},
				scales: {
					x: { grid: { display: false }, ticks: { color: "#94a3b8" } },
					y: { grid: { color: "#334155" }, ticks: { color: "#94a3b8" } },
				},
			},
		});
	} catch (error) {
		console.error("Erro ao renderizar gráfico:", error);
	}
}

function syncCurrencyOptions() {
	const fromValue = currencyFromSelect.value;
	const toValue = currencyToSelect.value;

	if (fromValue === toValue) {
		const primeiraDiferente = Array.from(currencyToSelect.options).find(
			(opt) => opt.value !== fromValue,
		);
		if (primeiraDiferente) {
			currencyToSelect.value = primeiraDiferente.value;
		}
	}

	Array.from(currencyToSelect.options).forEach((option) => {
		const isSame = option.value === currencyFromSelect.value;
		option.disabled = isSame;
		option.hidden = isSame;
	});
}

function changeCurrency() {
	syncCurrencyOptions();

	const fromCurrency = currencies[currencyFromSelect.value];
	const toCurrency = currencies[currencyToSelect.value];

	if (fromCurrency) {
		document.querySelector(".converter-name").textContent = fromCurrency.name;
		document.querySelector(".imagem-de").src = fromCurrency.image;
	}

	if (toCurrency) {
		document.querySelector(".convertido-name").textContent = toCurrency.name;
		document.querySelector(".imagem").src = toCurrency.image;
	}

	convertValues(false);
	atualizarGrafico();
}

converterForm.addEventListener("submit", (event) => {
	event.preventDefault();
	convertValues(true);
});

amountInput.addEventListener("input", () => {
	if (amountInput.classList.contains("input-error")) {
		clearError();
	}
});

currencyFromSelect.addEventListener("change", changeCurrency);
currencyToSelect.addEventListener("change", changeCurrency);

invertButton.addEventListener("click", () => {
	Array.from(currencyToSelect.options).forEach((opt) => {
		opt.disabled = false;
		opt.hidden = false;
	});

	const tempValue = currencyFromSelect.value;
	currencyFromSelect.value = currencyToSelect.value;
	currencyToSelect.value = tempValue;
	changeCurrency();
});

document.querySelectorAll(".periodo-btn").forEach((botao) => {
	botao.addEventListener("click", (evento) => {
		document.querySelectorAll(".periodo-btn").forEach((btn) => {
			btn.classList.remove("active");
		});
		evento.target.classList.add("active");
		periodoSelecionado = evento.target.getAttribute("data-dias");
		atualizarGrafico();
	});
});

document.querySelectorAll(".adicionar-valor").forEach((botao) => {
	botao.addEventListener("click", () => {
		const valorAdicionar = Number(botao.getAttribute("data-valor"));
		amountInput.value = Number(amountInput.value) + valorAdicionar;
		convertValues(true);
	});
});

changeCurrency();

setInterval(() => {
	const rawValue = amountInput.value;
	if (rawValue && Number(rawValue) > 0) {
		convertValues(false);
	}
}, 60000);
