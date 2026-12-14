import React, { Component } from "react";
import GetTemporada from "../functions/GetTemporada";
import { fetchHistorial, millorsDiades } from "../functions/sigacHistorial";

const PUNTUACIONS_URL = "https://sigac.cat/puntuacions";

class MillorsDiades extends Component {
	constructor(props) {
		super(props);
		this.state = {
			diades: null,
			error: false,
		};
	}
	componentDidMount() {
		fetchHistorial()
			.then(historial => this.setState({ diades: millorsDiades(historial, 100) }))
			.catch(() => this.setState({ error: true }));
	}
	render() {
		const capcalera = <>
			<h2>Millors Diades</h2>
			<p>
				Les puntuacions són les del <a href={PUNTUACIONS_URL} target="_blank" rel="noreferrer">SIGAC</a>: els tres millors castells i el millor pilar de cada actuació, amb la taula de puntuacions actual. En negreta, els castells que puntuen.
			</p>
			<h4>Top 100</h4>
			<p>
				La columna "Castells" no inclou els Pd4 de l'actuació.
			</p>
		</>;

		if (this.state.error) {
			return (<section className="resum-historic">
				{capcalera}
				<p className="error">No s'han pogut carregar les diades. Torna-ho a provar més tard.</p>
			</section>);
		}

		if (!this.state.diades) {
			return (<section className="resum-historic">
				{capcalera}
				<div className="loading" style={{marginTop: '2rem'}}></div>
			</section>);
		}

		const todaySeason = GetTemporada(new Date());

		return (<>
			<section>
				{capcalera}

				<table className="best-diades">
					<thead>
						<tr>
							<th></th>
							<th></th>
							<th>Data</th>
							<th>Actuació</th>
							<th>Població</th>
							<th>Castells</th>
							<th>Punts</th>
						</tr>
					</thead>
					<tbody>
						{
							this.state.diades.map((d, i) => (
								<tr key={d.edicio}>
									<td>{d.temporada === todaySeason ? <img src="/font-awesome/star.svg" alt="Aquesta temporada" className="this-season" /> : null}</td>
									<td>{i + 1}</td>
									<td>{d.data}</td>
									<td><a href={d.url} target="_blank" rel="noreferrer">{d.motiu}</a></td>
									<td>{d.ciutat}</td>
									<td>{
										d.castells.map((c, j) => (
											<React.Fragment key={j}>
												{j > 0 && ', '}
												<span className={c.compta ? "castell-count" : undefined}>{c.text}</span>
											</React.Fragment>
										))
									}</td>
									<td>{d.punts.toLocaleString("ca-ES")}</td>
								</tr>
							))
						}
					</tbody>
				</table>
			</section>
		</>);
	}
}

export default MillorsDiades;
