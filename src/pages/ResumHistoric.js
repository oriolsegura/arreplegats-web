import React, { Component } from "react";
import ResumCard from "../components/ResumCard";
import GetTemporada from "../functions/GetTemporada";
import { fetchHistorial, resumCastells } from "../functions/sigacHistorial";
import castells_map from "../data/castells-top.json";
import categories from "../data/categories-castells.json";

function dataSincronitzacio(iso) {
	if (!iso) return null;
	return new Date(iso).toLocaleDateString("ca-ES", { day: "numeric", month: "long", year: "numeric" });
}

class ResumHistoric extends Component {
	constructor(props) {
		super(props);
		this.state = {
			historial: null,
			error: false,
			temporada: null,
		};
	}
	componentDidMount() {
		fetchHistorial()
			.then(historial => this.setState({ historial }))
			.catch(() => this.setState({ error: true }));
	}
	getTemporades() {
		const temporadesHTML = [];
		const lastTemporada = GetTemporada(new Date());
		temporadesHTML.push(<option value="null" key="totes">--- TOTES ---</option>);
		for (let y = 1994; y < new Date().getFullYear(); y++)
			temporadesHTML.push(<option value={`${y}-${y+1}`} key={y}>Temporada {y}-{y+1}</option>);
		if (temporadesHTML[temporadesHTML.length - 1].props.value !== lastTemporada)
			temporadesHTML.push(<option value={lastTemporada} key={lastTemporada}>Temporada {lastTemporada}</option>);
		return temporadesHTML;
	}
	updateTemporada(e) {
		this.setState({ temporada: e.target.value === 'null' ? null : e.target.value });
	}
	renderCard(castell, key) {
		return <ResumCard
			key={key}
			castell={castell.castell}
			descarregats={castell.descarregats}
			carregats={castell.carregats}
			link={castell.castell in castells_map}
		/>;
	}
	render() {
		if (this.state.error) {
			return (<section className="resum-historic">
				<h2>Resum Històric</h2>
				<p className="error">No s'han pogut carregar els castells. Torna-ho a provar més tard.</p>
			</section>);
		}

		if (!this.state.historial) {
			return (<section className="resum-historic">
				<h2>Resum Històric</h2>
				<div className="loading"></div>
			</section>);
		}

		const { historial, temporada } = this.state;
		const resum = resumCastells(historial, temporada);
		const ambCategoria = new Set(categories.flatMap(categoria => categoria.castells));
		const puntuatsSenseCategoria = resum.filter(c => c.puntuat && !ambCategoria.has(c.castell));
		const noPuntuats = resum.filter(c => !c.puntuat && !ambCategoria.has(c.castell));
		const sincronitzat = dataSincronitzacio(historial.sincronitzat_at);

		return (<>
			<section className="resum-historic">
				<h2>Resum Històric</h2>

				<div className="historic-filter-container">
					<label htmlFor="castell">Filtra per temporades:</label>
					<div className="select-arrow">
						<select type="text" id="castell" onChange={this.updateTemporada.bind(this)}>
							{this.getTemporades()}
						</select>
						<div className="dblarrow"><b></b><i></i></div>
					</div>
				</div>

				{
					temporada === '2020-2021' && <p>Durant la temporada 2020-2021 no hi va haver castells universitaris a causa de l'aturada de l'activitat provocada per la COVID-19.</p>
				}

				{
					categories.map((categoria, i) => {
						const castells = resum.filter(c => categoria.castells.includes(c.castell));
						if (castells.length === 0) return null;
						return <div className="resum-wrap-wrap" key={`resum-wrap-${i}`}>
							<h4>{categoria.name}</h4>
							<div className="resum-wrap">
								{castells.map((c, j) => this.renderCard(c, `resum-${i}-card-${j}`))}
							</div>
						</div>
					})
				}
				{puntuatsSenseCategoria.length > 0 && <div className="resum-wrap-wrap">
					<h4>Altres castells</h4>
					<div className="resum-wrap">
						{puntuatsSenseCategoria.map((c, i) => this.renderCard(c, `altres-${i}`))}
					</div>
				</div>}
				{noPuntuats.length > 0 && <h4>Castells no puntuats</h4>}
				<div className="resum-wrap">
					{noPuntuats.map((c, i) => this.renderCard(c, `no-puntuat-${i}`))}
				</div>

				<p className="font-dades">
					Dades de l'<a href={historial.colla.url} target="_blank" rel="noreferrer">arxiu casteller del SIGAC</a>
					{sincronitzat && <>, actualitzades el {sincronitzat}</>}.
				</p>
			</section>
		</>);
	}
}

export default ResumHistoric;
