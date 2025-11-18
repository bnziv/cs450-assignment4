import React, { Component } from "react";
import * as d3 from "d3";

class InteractiveStreamGraph extends Component {
  componentDidUpdate() {
    const chartData = this.props.csvData;
    console.log("Rendering chart with data:", chartData);
    // Don't render if data is empty
    if (!chartData || chartData.length === 0) {
      return;
    }
    
    // Define the LLM model names to visualize
    const llmModels = ["GPT-4", "Gemini", "PaLM-2", "Claude", "LLaMA-3.1"];
    
    const colors = {
      "GPT-4": "#e41a1c",
      "Gemini": "#377eb8",
      "PaLM-2": "#4daf4a",
      "Claude": "#984ea3",
      "LLaMA-3.1": "#ff7f00"
    };

    const margin = { top: 20, right: 125, bottom: 50, left: 125 };
    const width = 600 - margin.left - margin.right;
    const height = 500 - margin.top - margin.bottom;

    const svg = d3.select(".svg_parent");
    svg.selectAll("*").remove();

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    chartData.forEach(d => {
      d.date = new Date(d.Date);
      llmModels.forEach(model => {
        d[model] = +d[model] || 0;
      });
    });

    chartData.sort((a, b) => a.date - b.date);

    const stack = d3.stack()
      .keys(llmModels)
      .offset(d3.stackOffsetWiggle)

    const series = stack(chartData);
    console.log("Stacked series:", series);

    // Create scales
    const xScale = d3.scaleTime()
      .domain(d3.extent(chartData, d => d.date))
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain([
        d3.min(series, layer => d3.min(layer, d => d[0])),
        d3.max(series, layer => d3.max(layer, d => d[1]))
      ])
      .range([height, 0]);

    const area = d3.area()
      .x((d, i) => xScale(d.data.date))
      .y0(d => yScale(d[0]))
      .y1(d => yScale(d[1]))
      .curve(d3.curveBasis);

    const tooltip = d3.select(".tooltip")
      .style("position", "absolute")
      .style("opacity", 0)
      .style("background-color", "white")
      .style("border", "1px solid #ddd")
      .style("border-radius", "4px")
      .style("padding", "10px")
      .style("z-index", "1000");

    g.selectAll(".layer")
      .data(series)
      .enter()
      .append("path")
      .attr("class", "layer")
      .attr("d", area)
      .style("fill", d => colors[d.key])
      .attr("opacity", 1)
      .on("mouseover", function(event, d) {
        d3.selectAll(".layer").attr("opacity", 0.3);
        d3.select(this).attr("opacity", 1);
        
        tooltip.style("opacity", 1);
        
        const modelData = chartData.map(item => ({
          date: item.Date,
          value: item[d.key]
        }));

        tooltip.html("");
        
        tooltip.append("div")
          .style("font-weight", "bold")
          .style("margin-bottom", "8px")
          .style("color", colors[d.key])
          .text(d.key);

        const miniWidth = 400;
        const miniHeight = 200;
        const miniMargin = { top: 10, right: 10, bottom: 30, left: 40 };
        const miniChartWidth = miniWidth - miniMargin.left - miniMargin.right;
        const miniChartHeight = miniHeight - miniMargin.top - miniMargin.bottom;

        const miniSvg = tooltip.append("svg")
          .attr("width", miniWidth)
          .attr("height", miniHeight);

        const miniG = miniSvg.append("g")
          .attr("transform", `translate(${miniMargin.left},${miniMargin.top})`);

        // Create scales for mini chart
        const xMiniScale = d3.scaleBand()
          .domain(modelData.map(d => d.date))
          .range([0, miniChartWidth])
          .padding(0.2);

        const yMiniScale = d3.scaleLinear()
          .domain([0, d3.max(modelData, d => d.value)])
          .range([miniChartHeight, 0]);

        miniG.selectAll(".bar")
          .data(modelData)
          .enter()
          .append("rect")
          .attr("class", "bar")
          .attr("x", d => xMiniScale(d.date))
          .attr("y", d => yMiniScale(d.value))
          .attr("width", xMiniScale.bandwidth())
          .attr("height", d => miniChartHeight - yMiniScale(d.value))
          .attr("fill", colors[d.key]);

        miniG.append("g")
          .attr("transform", `translate(0,${miniChartHeight})`)
          .call(d3.axisBottom(xMiniScale).tickFormat(d3.timeFormat("%b")))
          .selectAll("text")

        miniG.append("g")
          .call(d3.axisLeft(yMiniScale).ticks(5))
      })
      .on("mousemove", function(event) {
        const mouseX = event.pageX;
        const mouseY = event.pageY;
        
        tooltip
          .style("top", (mouseY + 10) + "px")
          .style("left", (mouseX + 10) + "px");
      })
      .on("mouseout", function() {
        d3.selectAll(".layer").attr("opacity", 1);
        tooltip.style("opacity", 0);
      });

    g.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale).ticks(d3.timeMonth.every(1)).tickFormat(d3.timeFormat("%b")))
      .selectAll("text")
      .style("text-anchor", "middle");

    g.append("text")
      .attr("x", width / 2)
      .attr("y", height + 40)
      .style("text-anchor", "middle")
      .text("Date");

    const legend = svg.append("g")
      .attr("class", "legend")
      .attr("transform", `translate(${width + margin.left + 40},${margin.top + 150})`);

    
    llmModels.reverse().forEach((model, i) => {
      const legendRow = legend.append("g")
        .attr("transform", `translate(0,${i * 25})`);

      legendRow.append("rect")
        .attr("width", 18)
        .attr("height", 18)
        .attr("fill", colors[model])
        .attr("opacity", 1);

      legendRow.append("text")
        .attr("x", 25)
        .attr("y", 13)
        .style("font-size", "12px")
        .text(model);
    });
  }

  render() {
    return (
      <div style={{ marginTop: "7rem" }}>
        <svg style={{ width: 600, height: 500 }} className="svg_parent" />
        <div className="tooltip"></div>
      </div>
    );
  }
}

export default InteractiveStreamGraph;