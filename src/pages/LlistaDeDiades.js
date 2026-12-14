import React, { Component } from "react";
import GetTemporada from "../functions/GetTemporada";
import FromEuropean from "../functions/FromEuropean";
import { diadesLlista, fetchHistorial } from "../functions/sigacHistorial";

class LlistaDeDiades extends Component {
	constructor(props) {
		super(props);
		const [year1, year2] = GetTemporada(new Date()).split('-');
		this.state = {
			diades: null,
			error: false,
			filtres: null,
			dateFrom: `${year1}-09-01`,
			dateTo: `${year2}-08-31`,
			poblacio: "none",
			castell: "none",
		};
	}
	componentDidMount() {
		fetchHistorial()
			.then(historial => this.setState({ diades: diadesLlista(historial) }))
			.catch(() => this.setState({ error: true }));
	}
	filtra() {
		this.setState(state => ({
			filtres: {
				dateFrom: new Date(state.dateFrom),
				dateTo: new Date(state.dateTo),
				poblacio: state.poblacio,
				castell: state.castell,
			},
		}));
	}
	diadesFiltrades() {
		const { diades, filtres } = this.state;
		if (!diades || !filtres) return [];

		return diades.filter(diada => {
			const date = FromEuropean(diada.data);
			if (filtres.dateFrom > date || date > filtres.dateTo) return false;
			if (filtres.poblacio !== 'none' && diada.ciutat !== filtres.poblacio) return false;
			if (filtres.castell !== 'none' && !diada.castellsNets.includes(filtres.castell)) return false;
			return true;
		});
	}
	renderFiltres() {
		const diades = this.state.diades || [];
		const poblacions = [...new Set(diades.map(diada => diada.ciutat.trim()).filter(Boolean))].sort();
		const castells = [...new Set(diades.flatMap(diada => diada.castellsNets))].sort();

		return (
			<div className="filters">
				<div className="container">
					<label htmlFor="date_from">Des de:</label>
					<input type="date" id="date_from" value={this.state.dateFrom} onChange={e => this.setState({ dateFrom: e.target.value })} />
				</div>
				<div className="container">
					<label htmlFor="date_to">Fins a:</label>
					<input type="date" id="date_to" value={this.state.dateTo} onChange={e => this.setState({ dateTo: e.target.value })} />
				</div>
				<div className="container">
					<label htmlFor="poblacio">Població:</label>
					<div className="select-arrow">
						<select type="text" id="poblacio" value={this.state.poblacio} onChange={e => this.setState({ poblacio: e.target.value })}>
							<option value="none">--- TOTES ---</option>
							{poblacions.map(city => <option value={city} key={city}>{city}</option>)}
						</select>
						<div className="dblarrow"><b></b><i></i></div>
					</div>
				</div>
				<div className="container">
					<label htmlFor="castell">Castell:</label>
					<div className="select-arrow">
						<select type="text" id="castell" value={this.state.castell} onChange={e => this.setState({ castell: e.target.value })}>
							<option value="none">--- TOTS ---</option>
							{castells.map(cast => <option value={cast} key={cast}>{cast}</option>)}
						</select>
						<div className="dblarrow"><b></b><i></i></div>
					</div>
				</div>
			</div>
		);
	}
	render() {
		const intro = <p>Durant la temporada 2020-2021 no hi va haver castells universitaris a causa de l'aturada de l'activitat provocada per la COVID-19.</p>;

		if (this.state.error) {
			return (<section>
				<h2>Llista de diades</h2>
				<p className="error">No s'han pogut carregar les diades. Torna-ho a provar més tard.</p>
			</section>);
		}

		if (!this.state.diades) {
			return (<section>
				<h2>Llista de diades</h2>
				{intro}
				<div className="llista-diades">
					{this.renderFiltres()}
					<div className="loading" style={{marginTop: '2rem'}}></div>
				</div>
			</section>);
		}

		const filtrades = this.diadesFiltrades();
		const filtrat = this.state.filtres !== null;

		return (<>
			<section>
				<h2>Llista de diades</h2>
				{intro}

				<div className="llista-diades">
					{this.renderFiltres()}
					<button className="btn filter-btn" onClick={() => this.filtra()}>Filtrar</button>

					{!filtrat && <h6 id="help">Utilitza els filtres de dalt per a buscar diades.</h6>}
					{filtrat && filtrades.length === 0 && <h6 id="no-results" className="error">No s'han trobat resultats per a aquesta búsqueda.</h6>}

					{filtrades.length > 0 && <table id="results" className="diades-table">
						<thead>
							<tr>
								<th>Data</th>
								<th>Actuació</th>
								<th>Població</th>
								<th>Castells</th>
							</tr>
						</thead>
						<tbody>
							{
								filtrades.map((diada, i) => (
									<tr className={i % 2 === 1 ? 'stripe' : ''} key={diada.edicio}>
										<td>{diada.data}</td>
										<td><a href={diada.url} target="_blank" rel="noreferrer">{diada.motiu}</a></td>
										<td>{diada.ciutat}</td>
										<td>{diada.castells.join(', ')}</td>
									</tr>
								))
							}
						</tbody>
					</table>}
				</div>
			</section>
		</>);
	}
}

export default LlistaDeDiades;
