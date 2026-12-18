// ==UserScript==
// @name         Stats Xente Script
// @namespace    http://tampermonkey.net/
// @version      0.311
// @description  Stats Xente Script for inject own data on Managerzone site
// @author       xente
// @match        https://www.managerzone.com/*
// @icon         https://statsxente.com/MZ1/View/Images/main_icon.png
// @license      GNU
// @connect      statsxente.com
// @connect      managerzone.com
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @require      https://code.jquery.com/jquery-3.7.1.js
// @downloadURL https://update.greasyfork.org/scripts/491442/Stats%20Xente%20Script.user.js
// @updateURL https://update.greasyfork.org/scripts/491442/Stats%20Xente%20Script.meta.js
// ==/UserScript==



(function () {
    'use strict';
    let filter_initial_date = getDate(true)
    let filter_final_date = getDate(false)
    let changeDates = true
    let tacticsMap = new Map();
    let cats = []
    let cats_stats = {}
    let statsKeys = {}
    let teams_data = "";
    let teams_stats = "";
    let searchClassName = ""
    let gk_line = ""
    let su_line = "unsetted";
    let fl_data = []
    let langs = new Map();
    let searchResults = []
    let percent = 0;
    let currentPage = 1;
    let contPlayersTM=1;
    let totalPages = 20
    let teamCache;
    let playersCache;
    let teamFinancesCache
    let isRunning = false;
    let currencies;
    let skillIndex
    let bg_transp = GM_getValue("bg_transp", "0.25");
    const positionsAbrev = new Map();
    positionsAbrev.set("None", "No");
    positionsAbrev.set("Goalkeeper", "Gk");
    positionsAbrev.set("Defender", "De");
    positionsAbrev.set("Midfielder", "Md");
    positionsAbrev.set("Striker", "St");
    positionsAbrev.set("Wing", "Wg");
    positionsAbrev.set("Goalkeeper_hockey", "Gk");
    positionsAbrev.set("Defender_hockey", "De");
    positionsAbrev.set("Center", "C");
    positionsAbrev.set("Wing_hockey", "Wg");
    const AUTOCLOSE = 5000;
    let queue = [];
    let playerPositions = new Map(JSON.parse(GM_getValue("playersPositions", "[]")));
    let playerPosColors = new Map(JSON.parse(GM_getValue("playerPosColors",JSON.stringify([
        ["Goalkeeper", "#a45408bf"],
        ["Defender", "#80a6ffbf"],
        ["Midfielder", "#65f465bf"],
        ["Striker", "#ff5555bf"],
        ["Wing", "#ff55fabf"],
        ["Goalkeeper_hockey", "#a45408bf"],
        ["Defender_hockey", "#80a6ffbf"],
        ["Center", "#65f465bf"],
        ["Wing_hockey", "#ff5555bf"],
        ["None", "#ff000000"],
    ]))));
    const badges = ["crew", "cm_epic", "cm_elite", "cm_legendary", "cm_champion", "cm_senior", "cm_gold", "cm_blue"];
    let isCM = false;
    let storedMonitors = []
    let telegramChatId = GM_getValue('telegramChatId', "")
    let maxed_imgs = new Map();
    maxed_imgs.set('maxed_soccer', "<img alt='' width='"+GM_getValue('soccer_ball_width')+"' height='"+GM_getValue('soccer_ball_height')+"' src='data:image/gif;base64,R0lGODlhDAAKAJEDAP////8AAMyZmf///yH5BAEAAAMALAAAAAAMAAoAAAIk3BQZYp0CAAptxvjMgojTEVwKpl0dCQrQJX3T+jpLNDXGlDUFADs='/>");
    maxed_imgs.set('unmaxed_soccer', "<img alt='' width='"+GM_getValue('soccer_ball_width')+"' height='"+GM_getValue('soccer_ball_height')+"' src='data:image/gif;base64,R0lGODlhDAAKAJEDAP///8zM/wAA/////yH5BAEAAAMALAAAAAAMAAoAAAIk3CIpYZ0BABJtxvjMgojTIVwKpl0dCQbQJX3T+jpLNDXGlDUFADs='/>");
    maxed_imgs.set('maxed_hockey', "<img alt='' width='"+GM_getValue('hockey_puck_width')+"' height='"+GM_getValue('hockey_puck_height')+"' src='data:image/gif;base64,R0lGODlhDAAKANUkAOXq//8pKunt//ZTVPz19dXZ+tzk/+NAV+bl+Ojs//4wMeWkreXp/f4tLvRMT+Dm/+Xr/7lra/4vMepKSv7///ZRUvz8/tmHhs/Z/+xKSfVeYNCJkfhFRPUxOuBUZvRsb9ri//39//hDQv8oKf///wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAACQALAAAAAAMAAoAAAZCQBLpMhqJMgiLkEQoOkeDwnLzdIowwuoTlNUWDRSSF/oIkUQBZ6BRAWiEkIlopPgsEhzPMgIQCBgOEiNLQh1PB4RBADs='/>");
    maxed_imgs.set('unmaxed_hockey', "<img alt='' width='"+GM_getValue('hockey_puck_width')+"' height='"+GM_getValue('hockey_puck_height')+"' src='data:image/gif;base64,R0lGODlhDAAKALMNAOnt/+Xr/9ri/6/A/6G1/73L/52x/8/Z/4Wf/32Z/1x9/0Rr/x9N/////wAAAAAAACH5BAEAAA0ALAAAAAAMAAoAAAQwsDXD2FJB6sot0UnHLYckdoJ5VmmzWoi0nAuxSIEyW0qxJBrFAAAYKCoaSYgD1EQAADs='/>");
    setCSSStyles()
    insertTaxCss()
    setLangSportCats()
    createModalMenu()
    waitToDOMById(createModalEventListeners, "saveButton", 5000)
    getUsernameData()
    checkScriptVersion().then()
    getSelects().then()

    /*GM_setValue("tmPlayerLeagues" + window.sport, "[]")
    GM_setValue("monitoredTeams_" + window.sport,[])
    GM_setValue("bids"+window.sport, "[]");*/

    let tmPlayerLeagues = new Map(JSON.parse(GM_getValue("tmPlayerLeagues" + window.sport, "[]")));
    let ownTMPlayers = new Map(JSON.parse(GM_getValue("ownTMPlayers" + window.sport, "[]")));
    let playersTacticsNT = new Map(JSON.parse(GM_getValue("playersTacticsNT"+window.sport, "[]")));
    let bids = new Map(JSON.parse(GM_getValue("bids"+window.sport, "[]")));
    let notes = new Map(JSON.parse(GM_getValue("notesPlayers_"+window.sport, "[]")));
    let excludedPlayers = new Map(JSON.parse(GM_getValue("excludedPlayers_"+window.sport, "[]")));
    let autoDeleteDaysLimit=parseInt(GM_getValue("autoDeleteDaysLimit","-1"))
    let partialsSkills = new Map(JSON.parse(GM_getValue("partialsSkills_"+window.sport, "[]")));
    let filtered
    if(window.sport==="soccer"){
        filtered = new Map([...playerPositions].filter(([key, value]) => typeof value === "string" && !value.includes("_hockey") && value !== "Center"));
    }else{
        filtered = new Map([...playerPositions].filter(([key, value]) => typeof value === "string" && (value.includes("_hockey") || value === "Center")));
    }
    const TOAST_TYPES = {
        outbid: {
            icon: '⚠️',
            label: "You've been outbid!",
            color: '#ef5350',
        },
        deadline: {
            icon: '⏰',
            label: 'Deadline in '+ GM_getValue("notifications_deadline_minutes"+window.sport, "15")+' minutes!',
            color: '#F5C800',
        },
        own: {
            icon: '👤',
            label: 'Your player has received a bid!',
            color: '#4caf50',
        },
        team_monitored: {
            icon: '🏷️',
            label: 'Player monitored for sale!',
            color: '#5988ff',
        },
    };
    setUsernameData()
    /// FUNCTIONS MENU
    setTimeout(function () {
        const urlParams = new URLSearchParams(window.location.search);
        if ((urlParams.has('p')) && (urlParams.get('p') === 'league') && (GM_getValue("leagueFlag"))) {
            getDeviceFormat()
            waitToDOM(leagues, ".nice_table", 0, 7000)
            waitToDOMById(topScorersTableEventListener, "league_tab_top_scorers", 5000)
            document.getElementById("league_tab_schedule").addEventListener("click", function () {
                let type = "regular"
                if (window.stx_device === "computer") {
                    type = "regular_calendar_league"
                }
                waitToDOM(() => calendarEloChange(type), ".mainContent", 0, 5000);
            });


            if(GM_getValue("playerSaleLeague")){
                getDeviceFormat()
                waitToDOM(onSalePlayers, ".nice_table", 0, 7000)
            }

        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'federations')
            && (urlParams.get('sub') === 'league') && (urlParams.get('tab') === 'division') && (GM_getValue("federationFlag"))) {
            waitToDOM(clashLeagues, ".nice_table", 0, 7000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'federations')
            && (urlParams.get('sub') === 'clash') && (GM_getValue("federationFlag"))) {
            getDeviceFormat()
            waitToDOM(clash, ".fed_badge", 0, 7000)
            waitToDOMById(clashEloMatches, "latest-challenges", 7000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'match')
            && (urlParams.get('sub') === 'result') && (GM_getValue("matchFlag"))) {


            waitToDOM(heatMap, ".scoreboard_container", 0, 7000)


            setTimeout(function () {
                waitToDOM(match, ".hitlist.statsLite.marker", 0, 7000)
            }, 2000);
        }

        //OWN PLAYERS PAGE
        if ((urlParams.has('p')) && (urlParams.get('p') === 'players') && (!urlParams.has('pid')) && (!urlParams.has('tid'))) {
            getDeviceFormat()
            if ((GM_getValue("partialSkills")) && ((!GM_getValue("onlySinglePagesSkills")))) {
                playerPartialSkills()
            }
            if (GM_getValue("playersFlag")) {
                waitToDOM(taxOnSell, ".player_name", 0, 7000)
                waitToDOM(playersPage, ".playerContainer", 0, 7000)
                waitToDOM(scoutReportEventListeners, ".playerContainer", 0, 7000)
                teamCache = new Map(JSON.parse(GM_getValue("TMteamsData_" + window.sport, "[]")));
                playersCache = new Map(JSON.parse(GM_getValue("TMplayersData_" + window.sport, "[]")));

                playersFilterEventListener()
            }

        }


        if ((urlParams.has('p')) && (urlParams.get('p') === 'players')&& (GM_getValue("trainingProgresPlayersPage"))) {
            getDeviceFormat()
            trainingPercentagesOnPlayersPage()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'players') && (urlParams.has('tid')) && (!urlParams.has('pid'))) {
            getDeviceFormat()
            waitToDOM(playersPageStatsAll, ".player_name", 0, 7000)
            waitToDOM(scoutReportEventListeners, ".player_name", 0, 7000)
            waitToDOM(comparePlayerOnTeams, ".player_name", 0, 7000)

        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'players') && (urlParams.has('pid'))) {
            getDeviceFormat()
            waitToDOM(taxOnSell, ".player_name", 0, 7000)
            waitToDOM(playersPageStats, ".player_name", 0, 7000)
            waitToDOM(scoutReportEventListeners, ".player_name", 0, 7000)
            if ((GM_getValue("partialSkills"))) {
                playerPartialSkills()
            }
            waitToDOM(insertSkillsNTPlayer,".player_name", 0, 7000)
            teamCache = new Map(JSON.parse(GM_getValue("TMteamsData_" + window.sport, "[]")));
            playersCache = new Map(JSON.parse(GM_getValue("TMplayersData_" + window.sport, "[]")));
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'youth_academy') && (urlParams.get('tab') === 'exchange')) {
            playerPartialSkills()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'rank') && (urlParams.get('sub') === 'countryrank')
            && (GM_getValue("countryRankFlag"))) {
            countryRank();
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'clubhouse')) {
            StatsXenteNextMatchesClubhouse()
            matchPredictor()
        }

        if (![...urlParams].length) {
            StatsXenteNextMatchesClubhouse()
            matchPredictor()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'friendlyseries')
            && (urlParams.get('sub') === 'standings') && (GM_getValue("flFlag"))) {
            waitToDOM(friendlyCupsAndLeagues, ".nice_table", 0, 7000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'friendlyseries') && (GM_getValue("flFlag"))) {
            waitToDOMById(topScorersTableEventListener, "ui-id-4", 5000)

            document.getElementById("ui-id-3").parentNode.addEventListener('click', function () {
                waitToDOM(() => calendarEloChange("regular"), ".mainContent", 0, 5000);
            });


        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'cup') && (urlParams.get('sub') === 'groupplay') && (GM_getValue("cupFlag"))) {
            waitToDOM(friendlyCupsAndLeagues, ".nice_table", 0, 7000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'private_cup') && (urlParams.get('sub') === 'groupplay') && (GM_getValue("cupFlag"))) {
            waitToDOM(friendlyCupsAndLeagues, ".nice_table", 0, 7000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'match') && (urlParams.get('sub') === 'played')) {

            if (!urlParams.has('hidescore')) {
                if ((!urlParams.has('tid')) && (GM_getValue("tacticsResultsFlag"))) {
                    waitToDOM(tactisResumeData, ".group", 0, 7000)
                }
                if (GM_getValue("eloPlayedMatchesFlag")) {
                    waitToDOM(lastMatchesELO, ".group", 0, 7000)
                }
                if (GM_getValue("forfeitMatches")) {
                    waitToDOM(lastMatchesForfeit, ".group", 0, 7000)
                }

                if (GM_getValue("eloNextMatchesFlag")) {
                    waitToDOM(nextMatches, ".group", 0, 7000)
                }
            } else {

                if (GM_getValue("eloNextMatchesFlag")) {
                    if (GM_getValue("eloHiddenPlayedMatchesFlag")) {
                        waitToDOM(nextMatches, ".group", 0, 7000)
                    }
                }

            }

        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'match') && (urlParams.get('sub') === 'scheduled')) {
            if (GM_getValue("eloNextMatchesFlag")) {
                waitToDOM(nextMatches, ".group", 0, 7000)
            }
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'team') && (GM_getValue("teamPageFlag"))) {
            getDeviceFormat()
            teamPage()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'profile')) {
            waitToDOM(profilePage, ".flex-wrap", 0, 7000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'rank') && (urlParams.has('sub')) &&
            (urlParams.get('sub') === 'userrank')) {
            usersRank()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'rank')) {
            eloRanks()
        }

        /* if ((urlParams.has('p')) && (urlParams.get('p') === 'clubhouse')){
            eloRanks()
        }*/

        if ((urlParams.has('p')) && (urlParams.get('p') === 'cup') && (urlParams.has('sub')) &&
            (urlParams.get('sub') === 'list')) {
            cupsListEventListener()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'private_cup') && (urlParams.has('cuptype')) &&
            (urlParams.get('cuptype') === 'partner')) {
            cupsListEventListener()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'training_report') && (GM_getValue("trainingReportFlag"))) {
            getDeviceFormat()
            waitToDOM(trainingReport, ".clippable.player_link", 0, 7000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'training_report') && (GM_getValue("trainingPercentages")) && (isCM)) {
            getDeviceFormat()
            waitToDOM(trainingReportPercentages, ".clippable.player_link", 0, 7000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'statistics')) {
            statsPage()
            statsPageEventListeners()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'national_teams') && (GM_getValue("nationalTeamFlag"))) {
            waitToDOMById(nationalTeamPage, "button_national_team", 5000)
            waitToDOMById(nationalTeamPage, "button_national_team_u21", 5000)
            waitToDOMById(insertNTPageEventListeners, "cid",5000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'national_teams') && (urlParams.get('sub') === 'tactics')) {
            processTacticSkillsData()
            getTacticsUseNationalTeam()
        }




        if ((urlParams.has('p')) && (urlParams.get('p') === 'transfer') && (GM_getValue("transfersFilterFlag"))) {
            deletePasedExcludedPLayers()
            getCurrencies()
            getDeviceFormat();
            waitToDOMById(insertScoutFilter, "players_container", 5000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'transfer') && (urlParams.get('sub') !== 'yourplayers')) {
            deletePasedExcludedPLayers()
            getCurrencies()
            teamCache = new Map(JSON.parse(GM_getValue("TMteamsData_" + window.sport, "[]")));
            playersCache = new Map(JSON.parse(GM_getValue("TMplayersData_" + window.sport, "[]")));
            teamFinancesCache = new Map(JSON.parse(GM_getValue("TMplayersFinancesData_" + window.sport, "[]")));
            resetCache(window.sport)
            getDeviceFormat();
            const observer = new MutationObserver((mutations) => {
                const changed = mutations.some((mutation) =>
                        mutation.addedNodes.length > 0 && (
                            mutation.target.id === "players_container" ||
                            [...mutation.addedNodes].some(node =>
                                    node.classList && (
                                        node.classList.contains("playerContainer") ||
                                        node.classList.contains("player_loading_div1")
                                    )
                            ) ||
                            [...mutation.addedNodes].some(node =>
                                node.querySelector?.('.player_loading_div1')
                            )
                        )
                );
                if (changed && !document.getElementById("players_container_stx")) {
                    console.log("----Event----")
                    addTeamInfoMarket().then();
                }
            });
            const el = document.getElementById("players_container");
            if (el) observer.observe(el, { childList: true, subtree: true });
            //});
            addTeamInfoMarket().then()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'players') && (urlParams.get('sub') === 'alt')) {
            getDeviceFormat()
            insertAvgRowAltTable()
            altTableEventListener()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') !== 'players')) {//Adds stats icon in players page, when click on player info
            insertPlayersLinkEventListeners()
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'tactics')) {
            playersCache = new Map(JSON.parse(GM_getValue("TMplayersData_" + window.sport, "[]")));
            processTacticSkillsData()

        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'transfer') && (urlParams.has('u')) && (GM_getValue("teamsFinancialMarket")) && (urlParams.get('sub') !== 'yourplayers')) {
            getCurrencies()
            if (GM_getValue("onlySinglePages")) {
                teamFinancesCache = new Map(JSON.parse(GM_getValue("TMplayersFinancesData_" + window.sport, "[]")))
                insertFinancialData(document.getElementById("thePlayers_0")).then()
            }
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'transfer') && (urlParams.get('sub') === 'yourplayers') && (GM_getValue("gameNotifications"))) {
            insertGameNotificationsForm()
            getDeviceFormat()
            onSalePlayersMonitors(true)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'shortlist')) {
            waitToDOMById(transfersShortList, "shortlist_window", 5000)
        }

        if ((urlParams.has('p')) && (urlParams.get('p') === 'training_home')) {
            waitToDOMById(showChips, "tc_chips", 5000)
        }



        if (urlParams.has('p') && urlParams.get('p') === 'match' && ['scheduled', 'played'].includes(urlParams.get('sub')) && (GM_getValue("daysNames"))) {
            let selectElements = document.getElementsByName('limit');
            if (selectElements.length > 0) {
                let selectElement = selectElements[0];
                selectElement.addEventListener('change', function () {
                    waitToDOM(insertWeekdayNames, ".group", 0, 7000)

                });
            }
            selectElements = document.getElementsByName('selectType');
            if (selectElements.length > 0) {
                let selectElement = selectElements[0];
                selectElement.addEventListener('change', function () {
                    waitToDOM(insertWeekdayNames, ".group", 0, 7000)
                });
            }
            insertWeekdayNames()
        }




        //waitToDOMById(setUsernameData, "header-username", 5000)
    }, 1000);




    if (GM_getValue("gameNotifications")) {
        let TWO_MINS = 2 * 60 * 1000;
        let lastExec = GM_getValue("lastBidCheck"+window.sport, 0);
        let now = Date.now();
        if (now - lastExec > TWO_MINS) {
            notifyBids();
            GM_setValue("lastBidCheck"+window.sport, Date.now());
        }
        setInterval(() => {
            console.log("Getting Bids....");
            notifyBids();
            GM_setValue("lastBidCheck"+window.sport, Date.now());
        }, TWO_MINS);
    }
    if (GM_getValue("monitorTeams")) {
        let monitoredTeams = GM_getValue("monitoredTeams_" + window.sport, []);
        if(monitoredTeams.length>GM_getValue("monitorsCount"+window.sport, 0)){
            GM_setValue("lastMonitorCheck"+window.sport, 0);
        }
        GM_setValue("monitorsCount"+window.sport,monitoredTeams.length);
        let FIFTEEN_MINS = 15 * 60 * 1000;
        let lastExec = GM_getValue("lastMonitorCheck"+window.sport, 0);
        let now = Date.now();
        if (now - lastExec > FIFTEEN_MINS) {
            getDeviceFormat()
            onSalePlayersMonitors(false);
            GM_setValue("lastMonitorCheck"+window.sport, Date.now());
        }
        setInterval(() => {
            console.log("Getting Teams Monitors....");
            getDeviceFormat()
            onSalePlayersMonitors(false);
            GM_setValue("lastMonitorCheck"+window.sport, Date.now());
        }, FIFTEEN_MINS);
    }

    // openOutbidPopup(230814719, 'Jurre de Rooy',-1,"deadline");





    //BUTTONS EVENT LISTENERS
    const urlParams = new URLSearchParams(window.location.search);
    if ((urlParams.get('p') === 'friendlyseries') || (urlParams.get('p') === 'federations')) {
        waitToDOMById(tableFLAndClashEventListener, "ui-id-2", 5000)
    }
    if ((urlParams.get('p') === 'cup') || (urlParams.get('p') === 'private_cup')) {
        waitToDOMById(tableCupsEventListener, "ui-id-4", 5000)
    }
    waitToDOMById(tableLeaguesEventListener, "league_tab_table", 5000)
    function scoutReportEventListeners() {
        document.querySelectorAll('.player_icon_placeholder.scout_report')
            .forEach(element => {
                element.addEventListener('click', function () {
                    let countsMap = new Map();
                    setTimeout(() => {
                        let starsSpans = document.querySelectorAll('span.stars');
                        starsSpans.forEach((span, index) => {
                            let is = span.querySelectorAll('i.fa.fa-star.fa-2x.lit');
                            countsMap.set(index, is.length);
                        });
                        let dl = document.querySelector('dl');
                        let dd = document.createElement('dd');
                        dd.style.display = 'block';
                        dd.style.justifyContent = 'center';
                        dd.style.alignItems = 'center';
                        dd.innerHTML = `
  <button class="btn-save" id="showScout" style="
    display: block;
    align-items: center;
    justify-content: center;
    gap: 0.4em;
    width: 25em;
    height: 1.75em;
    padding: 0 10px;
    color: white;
    background-color: rgb(228, 200, 0);
    font-family: 'Roboto',serif;
    font-weight: bold;
    font-size: revert;
    border: none;
    cursor: pointer;
    border-radius: 3px;
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.3);
    box-shadow: 0 1px 1px rgba(0, 0, 0, 0.3);
  ">
    <img src="https://statsxente.com/MZ1/View/Images/main_icon.png" width="15" height="15" alt="icon">
    <span>Scout Analysis</span>
  </button>

`;

                        if (dl) {
                            dl.appendChild(dd);
                        }
                        let btn = document.getElementById('showScout');
                        btn.addEventListener('click', () => {
                            let link = "https://statsxente.com/MZ1/View/scoutReportAnalyzer.php?tamper=yes&sport=" + window.sport + "&maxStar=" + countsMap.get(0) + "&minStar=" + countsMap.get(1) + "&sp=" + countsMap.get(2);
                            openWindow(link, 0.95, 1.25);
                        });

                    }, 1000);


                });
            });
    }
    function statsPageEventListeners() {

        let mainDiv = document.querySelectorAll('.statsTabs');
        let uls = mainDiv[0].querySelectorAll('ul');
        let lis = uls[0].querySelectorAll('li');

        lis.forEach(li => {
            li.addEventListener('click', () => {
                setTimeout(function () {
                    statsPage()
                }, 1000);

            });
        });

    }
    function altTableEventListener() {
        document.getElementById("filterSubmitContainer").addEventListener('click', function () {
            getDeviceFormat()
            setTimeout(function () {
                insertAvgRowAltTable()
            }, 1500);
        });
    }
    function playersFilterEventListener() {

        document.getElementById("filterSubmit").addEventListener("click", function () {

            setTimeout(function () {

                if ((GM_getValue("partialSkills")) && ((!GM_getValue("onlySinglePagesSkills")))) {
                    playerPartialSkills()
                }
                if (GM_getValue("playersFlag")) {
                    waitToDOM(taxOnSell, ".player_name", 0, 7000)
                    waitToDOM(playersPage, ".playerContainer", 0, 7000)
                    waitToDOM(scoutReportEventListeners, ".playerContainer", 0, 7000)
                    teamCache = new Map(JSON.parse(GM_getValue("TMteamsData_" + window.sport, "[]")));
                    playersCache = new Map(JSON.parse(GM_getValue("TMplayersData_" + window.sport, "[]")));
                }

            }, 4000);
        });

    }
    function tableLeaguesEventListener() {
        document.getElementById("league_tab_table").addEventListener('click', function () {
            if (document.getElementById("showMenu") === null) {
                waitToDOM(leagues, ".nice_table", 0, 7000)
            }
        });

    }
    function tableCupsEventListener() {
        document.getElementById("ui-id-4").parentNode.addEventListener('click', function () {
            if (document.getElementById("showMenu") === null) {
                if (GM_getValue("cupFlag")) {
                    waitToDOM(friendlyCupsAndLeagues, ".nice_table", 0, 7000)
                }
            }


            viewButtonCupsEventListener()


        });

        document.getElementById("ui-id-3").parentNode.addEventListener('click', function () {
            waitToDOMById(() => calendarEloChange("cup_matches"), "cup_match_schedule_hitlist", 5000);
        });



    }
    function viewButtonCupsEventListener() {
        document.addEventListener('click', function (event) {
            if ((event.target) && ((event.target.parentNode.id === 'view_btn') || (event.target.parentNode.parentNode.id === 'view_btn'))) {
                setTimeout(function () {
                    if (document.getElementById("showMenu") === null) {
                        if (GM_getValue("cupFlag")) {
                            if (!document.getElementById("showMenu")) {
                                waitToDOM(friendlyCupsAndLeagues, ".nice_table", 0, 7000)
                            }
                        }
                    }
                }, 1000);
            }
        });

    }
    function tableFLAndClashEventListener() {
        document.getElementById("ui-id-2").parentNode.addEventListener('click', function () {
            if (document.getElementById("showMenu") === null) {
                const urlParams = new URLSearchParams(window.location.search);
                if (urlParams.get('fsid')) {
                    if (GM_getValue("flFlag")) {
                        waitToDOM(friendlyCupsAndLeagues, ".nice_table", 0, 7000)
                    }
                } else {
                    waitToDOM(clashLeagues, ".nice_table", 0, 7000)
                }

            }
        });
    }
    async function showTopScorersData(button_id_el) {

        let flagShow = true
        let idComp = "null"
        if (button_id_el === "ui-id-4") {
            fl_data = await fetchExistsFL(urlParams.get('fsid'))
            idComp = fl_data['id']
            if (idComp === "null") {
                flagShow = false
            }
        }
        if (flagShow) {
            let minValueText = " Min Goals:"
            if (window.sport === "hockey") { minValueText = " Min Time:" }
            let posSelect = GM_getValue("posSelect_" + window.sport)
            let stats_select = GM_getValue("statsSelect_" + window.sport)
            let min_values = GM_getValue("minValues")
            let sortSelect = '<select style="width: 4.5em;" id="sortValue"><option value="DESC">Desc</option><option value="ASC">Asc</option></select>';

            let txt = 'Sort: ' + sortSelect + 'Pos: ' + posSelect
            txt += ' Matches: <input style="width:2.25em;" type="text" id="pj" value="0" placeholder="Minimium matches" data-np-intersection-state="visible"> '
            txt += ' <span id="minValueText">' + minValueText + '</span> <input style="width:2.25em;" type="text" id="minValue" value="0" placeholder="Minimium matches" data-np-intersection-state="visible"> '
            txt += 'Stats:' + stats_select + ' Teams:'
            let ri = document.getElementsByClassName("floatRight")
            let selects = ri[1].querySelectorAll("select");

            let li = document.getElementsByClassName("floatLeft")
            let spans = ri[1].querySelectorAll("span");

            let clone = spans[0].cloneNode(true);
            li[0].appendChild(clone);
            //spans[0].remove();

            let select = selects[0]
            select.style.width = "10em"
            select.querySelectorAll("option").forEach(option => {
                option.removeAttribute("selected");
            });

            const nuevoOption = document.createElement("option");
            nuevoOption.textContent = "All"; // Texto visible
            nuevoOption.value = "-1"; // Valor del option
            nuevoOption.selected = true;

            select.insertBefore(nuevoOption, select.firstChild);
            select.selectedIndex = 1;
            select.dispatchEvent(new Event('change'));
            select.selectedIndex = 0;
            select.dispatchEvent(new Event('change'));


            spans[0].insertAdjacentHTML("beforebegin", '<button class="btn-save" style="width: 6.6em; height:1.75em; padding: 0 0; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="showStats"><i class="bi bi-bar-chart-fill" style="font-style:normal;"> Show Stats</i></button>');
            spans[0].remove();
            ri[1].innerHTML = txt + ri[1].innerHTML

            let tables = document.getElementsByClassName("hitlist hitlist-compact-list-included tablesorter marker")
            let table = tables[0]



            document.getElementById('valor').addEventListener('change', function (e) {
                document.getElementById("minValueText").innerText = " Min " + min_values[e.target.value] + ":"
            });


            document.getElementById("showStats").addEventListener('click', function () {
                let texto = select.id;
                let idSelect = select.id
                let parts = texto.split("_");
                let league_id = parts[parts.length - 1];
                if (idComp !== "null") {
                    league_id = idComp
                }
                let selectValor = document.getElementById("valor");
                let selectedValue = selectValor.value;
                let urlParams = new URLSearchParams(window.location.search);

                let typeKey
                if (urlParams.has('type')) {
                    typeKey = urlParams.get("type")
                } else {
                    typeKey = "friendlyseries"
                }


                let txt = "https://statsxente.com/MZ1/Functions/tamper_player_stats_records.php?table=" + statsKeys[typeKey + "_" + window.sport] + "&pj=" + document.getElementById("pj").value + "&idLiga=" + league_id +
                    "&valor=" + encodeURIComponent(selectedValue) + "&equipo=" + document.getElementById(idSelect).value + "&categoria=" + cats_stats[typeKey]
                    + "&ord=" + document.getElementById("sortValue").value + "&posicion=" + document.getElementById("positionValue").value + "&minValue=" + document.getElementById("minValue").value;
                let keyValue = selectValor.options[selectValor.selectedIndex].text;
                let teamId = document.getElementById(idSelect).value
                let ris = document.getElementsByClassName("floatRight")
                let clase = "loader-" + window.sport
                ris[1].insertAdjacentHTML("afterend", "<div id='hp_loader'></br></br></br><div style='width:50%; margin: 0 auto; text-align: center;'><b>Loading...</b><div id='loader' class='" + clase + "' style='height:25px'></div></div></div>");
                playerStatsOnTopScores(table, txt, selectedValue, keyValue, teamId)

            });
        }
    }
    function topScorersTableEventListener() {
        if (!document.getElementById('showStats')) {
            let button_id_el = "none"
            if (document.getElementById("league_tab_top_scorers")) {
                button_id_el = "league_tab_top_scorers"
            } else {
                button_id_el = "ui-id-4"
            }
            document.getElementById(button_id_el).addEventListener('click', function () {

                waitToDOMArgs(showTopScorersData, ".hitlist.hitlist-compact-list-included.tablesorter.marker", 0, 7000, button_id_el)
            });

        }

    }
    function cupsListEventListener() {
        document.getElementById("ui-id-3").parentNode.addEventListener('click', function () {
            if (document.getElementById("showMenu") === null) {
                waitToDOM(showCountriesAndTeamIds, ".hitlist.hitlist-compact-list-included", 0, 7000)

            }

        });
    }
    function altTableEventListeners(table, indexes, isMobile) {
        table.querySelectorAll('.snapshot__check-player').forEach(chk => {
            chk.addEventListener('change', () => updateAltTable(table, indexes, isMobile));
        });
        const checkAll = table.querySelector('.snapshot__check-all');
        if (checkAll) {
            checkAll.addEventListener('change', () => {
                table.querySelectorAll('.snapshot__check-player').forEach(chk => {
                    chk.checked = checkAll.checked;
                });
                updateAltTable(table, indexes, isMobile);
            });
        }
    }
    function insertPlayersLinkEventListeners() {
        playersCache = new Map(JSON.parse(GM_getValue("TMplayersData_" + window.sport, "[]")));
        document.addEventListener('click', (e) => {
            let player = e.target.closest('.player_link');
            if (!player) return;
            getDeviceFormat()
            waitToDOM(insertSkillsNTPlayer,".player_name", 0, 7000)
            waitToDOM(playersPageStats, ".player_name", 0, 7000)
            waitToDOM(scoutReportEventListeners, ".player_name", 0, 7000)
            waitToDOM(taxOnSell, ".player_name", 0, 7000)
            waitToDOM(playerPartialSkills, ".player_name", 0, 7000)



        });


    }
    function insertNTPageEventListeners(){
        let ul=document.getElementById("nt-tabs").querySelector("ul")
        let lis=ul.querySelectorAll("li")

        let alt_el = [...document.querySelectorAll('a[href]')].find(el => el.getAttribute('href').includes('ajax.php?p=nationalTeams&sub=alt_view'));
        let alt_view=alt_el?.id || "ui-id-9"


        let search_el = [...document.querySelectorAll('a[href]')].find(el => el.getAttribute('href').includes('ajax.php?p=nationalTeams&sub=search'));
        let search=search_el?.id || "ui-id-10"

        let tactics_el = [...document.querySelectorAll('a[href]')].find(el => el.getAttribute('href').includes('tactics-tab-content'));
        let tactics=tactics_el?.id || "ui-id-11"


        document.getElementById("ui-id-1")?.parentNode?.addEventListener('click', function () { //Alternatice View
            waitToDOMById(nationalTeamPage, "button_national_team", 5000)
        });

        document.getElementById("ui-id-2")?.parentNode.addEventListener('click', function () { //Players View
            waitToDOM(insertTacticsOnPlayersPageNT, ".playerContainer", 0, 7000)
        });

        document.getElementById("ui-id-4").parentNode.addEventListener('click', function () { //Matches Page View
            waitToDOMById(eloNationalPage, "fixtures-results-list", 5000)
        });



        document.getElementById(alt_view)?.parentNode?.addEventListener('click', function () { //Alternatice View
            getDeviceFormat()
            waitToDOMById(insertAvgRowAltTable, "playerAltViewTable", 5000)
        });

        document.getElementById(search)?.parentNode?.addEventListener('click', function () { //Search view
            waitToDOMById(insertNTSearchForm,"searchForm",5000)
        });

        document.getElementById(tactics)?.parentNode?.addEventListener('click', function () { //Tactics View
            waitToDOMById(getTacticsUseNationalTeam,"player_filters",5000)
        });

    }
    function sliderEventListeners(){
        const toggleWrap = document.getElementById("slider");
        const checkbox = toggleWrap.querySelector("#teams-users-toggle");
        const label    = toggleWrap.querySelector("#toggle-label");
        const track    = toggleWrap.querySelector("#toggle-track");
        const thumb    = toggleWrap.querySelector("#toggle-thumb");
        checkbox.addEventListener("change", async () => {
            if (checkbox.checked) {
                label.textContent   = "Users";
                track.style.background = "#686e5f";
                track.style.borderColor = "#2e5000";
                thumb.style.transform   = "translateX(22px)";
                thumb.style.background=GM_getValue("bg_native");
                if (!document.querySelector('[id^="users_td_"]')) {
                    await insertUsersTMMonitors();
                    document.querySelectorAll('td[id^="teams_td_"]').forEach(td => td.style.display = "none");
                }else{
                    document.querySelectorAll('td[id^="teams_td_"]').forEach(td => td.style.display = "none");
                    document.querySelectorAll('td[id^="users_td_"]').forEach(td => td.style.display = "table-cell");
                }

            } else {
                label.textContent   = "Teams";
                track.style.background = GM_getValue("bg_native");
                track.style.borderColor = "#8a6200";
                thumb.style.transform   = "translateX(0)";
                thumb.style.background="#686e5f";

                document.querySelectorAll('td[id^="teams_td_"]').forEach(td => td.style.display = "table-cell");
                document.querySelectorAll('td[id^="users_td_"]').forEach(td => td.style.display = "none");
            }
        });
    }


    //Workers
    const workerCode = `
self.onmessage = function (e) {
    const { elementos, sport, skillsNames, tacticsList, flagStats } = e.data;
    let players = [];
    let lines = [];
    let gk_line = "";
    let su_line = "";

    // Procesar cada elemento
    for (let i = 0; i < elementos.length; i++) {
        let playerValues = {
            id: elementos[i].id,
            skills: [],
            lines: [],
            tacticsPosition: {},
            tactics: [],
            age: parseInt(elementos[i].age),
        };

        // Procesar tácticas y líneas
        for (let j = 0; j < elementos[i].tactics.length; j++) {
            const tactic = elementos[i].tactics[j].name;
            const line = elementos[i].tactics[j].line;

            if(sport=="soccer"){
            if (line.includes(",")) {
                                var fin = line.indexOf(',');
                                su_line = line.substring(0, fin);
                            }


            }


            playerValues.tactics.push(tactic);
            playerValues.tacticsPosition[tactic] = line;

            // Usar un Set para evitar líneas duplicadas
            if (!lines.includes(line)) {
                lines.push(line);
                playerValues.lines.push(line);
            }
        }
        var key=0;
        if(sport=="soccer"){
        key=1;
        }

        // Procesar habilidades
        for (let j = 0; j < elementos[i].skills.length-key; j++) {
            playerValues.skills.push(elementos[i].skills[j]);
        }

        players.push(playerValues);
    }

    // Enviar datos procesados al hilo principal
    self.postMessage({ players:players, lines: [...new Set(lines)], gk_line:gk_line, su_line:su_line, tacticsList: [...new Set(tacticsList)], skillsNames:skillsNames });
};
`;
    //Show training chips
    function showChips(){
        fetch('https://www.managerzone.com/ajax.php?p=event&sub=chips-content&sport='+window.sport,{
            method: "GET",
            credentials: "include"
        })
            .then(response => response.text())
            .then(html => {
                const parser = new DOMParser();
                const doc = parser.parseFromString(html, 'text/html');

                const elemento = doc.getElementById('tc-chips-wrapper');
                document.getElementById("info_box").insertAdjacentHTML('afterend', '<div class="mz_powerboxContent" style="margin-top: -10px;flex: 1 1 320px;box-sizing: border-box;">'+elemento.outerHTML+"</div>");

            });
    }
    // Insert weekday names
    function insertWeekdayNames(){
        let color="#03a9f48a";
        if(window.sport=="soccer"){
            color="#50ff72a3"
        }
        document.querySelectorAll('dd.group').forEach(dd => {
            const texto = dd.textContent.trim();
            const m = texto.match(/^(\d{2})-(\d{2})-(\d{4})$/);
            if (!m) return;
            const [, d, mes, a] = m;
            const fecha = new Date(a, mes - 1, d);
            let dia = fecha.toLocaleDateString(navigator.language, { weekday: 'long' });
            dia = dia.charAt(0).toLocaleUpperCase(navigator.language) + dia.slice(1);
            dd.innerHTML = `${texto} (<span style='background-color:${color};'>${dia}</span>)`;
        });
    }
    //Training percentages
    async function trainingReportPercentages() {
        skillIndex = await trainingSkillsIndex()
        const tablas = document.querySelectorAll(
            "table.tablesorter.hitlist.marker.trainingReportTable.hitlist-compact-list-included"
        );
        const primerasDos = Array.from(tablas).slice(0, 2);
        let cont = 0
        for (const tabla of primerasDos) {
            let key = "green"
            let bg_color = "#5d7f13"
            if (window.sport === "hockey") { bg_color = "#217fc4" }
            if (tabla.innerHTML.includes("bar_neg")) {
                key = "red"
                bg_color = "#d04747"
            }
            cont++;
            if ((cont === 2) && (key === "green")) {
                return;
            }
            const elementos = [...tabla.querySelectorAll(".clippable.player_link")];
            const chunks = [];
            for (let i = 0; i < elementos.length; i += 10) {
                chunks.push(elementos.slice(i, i + 10));
            }
            let clase = "loader-" + window.sport
            for (let i = 0; i < elementos.length; i++) {
                const href = elementos[i].href;
                const url = new URL(href);
                const pid = url.searchParams.get("pid");
                const td1 = elementos[i].closest("td");
                if (window.stx_device === "mobile") {
                    elementos[i].insertAdjacentHTML("afterend", "<div id='hp_loader" + pid + "'><div style='width:50%;'><div id='loader' class='" + clase + "' style='height:1em;'></div></div></div>");
                } else {
                    td1.nextElementSibling.nextElementSibling.nextElementSibling.insertAdjacentHTML("beforeend", "<div id='hp_loader" + pid + "'><div style='width:50%;'><div id='loader' class='" + clase + "' style='height:1em;'></div></div></div>");
                }
                //elementos[i].insertAdjacentHTML("afterend", "<div>aa</div>");
            }

            for (const chunk of chunks) {
                const results = await Promise.all(chunk.map(async (el) => {
                    const href = el.href;
                    const url = new URL(href);
                    const pid = url.searchParams.get("pid");
                    return { el, data: await getTrainingHistory(pid) };
                }));

                // Procesar resultados ya resueltos
                for (const { el, data } of results) {
                    const href = el.href;
                    const url = new URL(href);
                    const pid = url.searchParams.get("pid");

                    const td = el.closest("td");
                    const siguienteTd = td.nextElementSibling.nextElementSibling;
                    const span = siguienteTd.querySelector("span.clippable");
                    if (span === null) { break; }
                    const skill_name = span.textContent.trim();

                    let percent = data.get(skill_name)[key]["tp"];
                    let days = data.get(skill_name)[key]["td"];
                    let days_pretty = Math.ceil(days);
                    let percent_pretty = new Intl.NumberFormat(window.userLocal, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }).format(Number.parseFloat(percent));
                    let txt = `
      <div class="stx-progress-bar">
        <span class="stx-progress-label">${percent_pretty}% (${days_pretty})</span>
        <div class="stx-progress-fill" style="width: ${percent}%; background-color:${bg_color} !important;"></div>
      </div>
    `;
                    if (window.stx_device === "mobile") {
                        el.insertAdjacentHTML("afterend", txt);
                    } else {
                        siguienteTd.nextElementSibling.insertAdjacentHTML("beforeend", txt);
                    }
                    document.getElementById("hp_loader" + pid).remove()
                }
            }
        }

        document.querySelectorAll('[id*="hp_loader"]').forEach(el => {
            el.remove();
        });

    }
    //Player partial skills
    async function playerPartialSkills() {
        skillIndex = await trainingSkillsIndex()
        const players = document.querySelectorAll('.playerContainer');

        let init_index = -1;
        const results = [];
        let chunkSize = 2
        let initial_index = 0, final_index = chunkSize;
        let players_arr = Array.from(players);
        for (let i = 0; i < players_arr.length; i += chunkSize) {
            const chunk = players_arr.slice(i, i + chunkSize);

            const promises = chunk.map(async (player) => {
                const playerId = player.querySelector('.player_id_span').textContent.trim();
                return await getTrainingHistory(playerId);
            });

            const chunkResults = await Promise.all(promises);
            results.push(...chunkResults);

            chunk.forEach((player, k) => processPartialSkills(player, chunkResults[k]));
        }
    }
    async function playerPartialSkillsAlternative() {
        skillIndex = await trainingSkillsIndex()
        const res = await fetch("https://www.managerzone.com/?p=players", {
            method: "GET",
            credentials: "include"
        });
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const players = doc.querySelectorAll('.playerContainer');

        let init_index = -1;
        const results = [];
        let chunkSize = 2
        let initial_index = 0, final_index = chunkSize;
        let players_arr = Array.from(players);
        for (let i = 0; i < players_arr.length; i += chunkSize) {
            const chunk = players_arr.slice(i, i + chunkSize);
            const promises = chunk.map(async (player) => {
                const playerId = player.querySelector('.player_id_span').textContent.trim();
                return await getTrainingHistory(playerId);
            });
            const chunkResults = await Promise.all(promises);
            results.push(...chunkResults);
            chunk.forEach((player, k) => processPartialSkills(player, chunkResults[k]));
        }
        document.getElementById("hp_loader").remove()
    }
    //Telegram players monitors
    function insertPlayerMonitor(link) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: "GET",
                url: link,
                onload: function (response) {
                    let jsonResponse = JSON.parse(response.responseText);
                    resolve(jsonResponse)
                },

                onerror: function (error) {
                    reject(error)
                }
            });

        });
    }
    function getMonitors(link) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: "GET",
                url: link,
                onload: function (response) {
                    let jsonResponse = JSON.parse(response.responseText);
                    resolve(jsonResponse)
                },

                onerror: function (error) {
                    reject(error)
                }
            });

        });
    }
    //Transfer monitor
    function insertGameNotificationsForm(){
        if (GM_getValue("notifications_own-players"+window.sport) === undefined) GM_setValue("notifications_own-players"+window.sport, true);
        if (GM_getValue("notifications_outbids"+window.sport) === undefined) GM_setValue("notifications_outbids"+window.sport, true);
        if (GM_getValue("notifications_deadline"+window.sport) === undefined) GM_setValue("notifications_deadline"+window.sport, true);
        if (GM_getValue("notifications_deadline_minutes"+window.sport) === undefined) GM_setValue("notifications_deadline_minutes"+window.sport, "15");

        let filterDiv = `
        <div class="tmstx-checkbox-row" style="display: inline-flex;">
          <input type="checkbox" id="tmstx-chk-own-player" name="own-players">
          <label for="tmstx-chk-own-player">Own players</label>
        </div>

        <div class="tmstx-checkbox-row" style="display: inline-flex;">
          <input type="checkbox" id="tmstx-chk-outbids" name="outbids">
          <label for="tmstx-chk-outbids">Outbids</label>
        </div>

        <div class="tmstx-checkbox-row" style="display: inline-flex;">
          <input type="checkbox" id="tmstx-chk-deadline" name="deadline">
          <label for="tmstx-chk-deadline">Deadline</label>
          <select id="deadline_minutes" class="statsxente" style="background-color: ${GM_getValue("bg_native")};
          padding: 6px 3px;
          border-radius: 3px;
          width: 9em;
          border-color:black;
          color: ${GM_getValue("color_native")};
          font-family: Roboto;
          font-weight: bold;
          font-size: revert;">
           <option value="15">15 Minutes</option>
           <option value="30">30 Minutes</option>
           <option value="60">60 Minutes</option>
          </select>
          <button class="stx-btn-nt" id="reset-bids" style="align-self: stretch; height:auto;">Reset</button>
        </div>

        <div id="div-monitors" class="tmstx-checkbox-row" style="display: inline-flex;">

        </div>


   `;
        let el = document.querySelector('[name="monitorform"]');

        el.insertAdjacentHTML('afterend', filterDiv);
        document.getElementById("tmstx-chk-own-player").checked = GM_getValue("notifications_own-players"+window.sport, true);
        document.getElementById("tmstx-chk-outbids").checked = GM_getValue("notifications_outbids"+window.sport, true);
        document.getElementById("tmstx-chk-deadline").checked = GM_getValue("notifications_deadline"+window.sport, true);
        document.getElementById("deadline_minutes").value = GM_getValue("notifications_deadline_minutes"+window.sport, "15");

        ["tmstx-chk-own-player","tmstx-chk-outbids","tmstx-chk-deadline"].forEach(id => {
            document.getElementById(id).addEventListener("change", function() {
                GM_setValue("notifications_" + this.name+window.sport, this.checked);
            });
        });

        document.getElementById("deadline_minutes").addEventListener("change", function() {
            GM_setValue("notifications_deadline_minutes"+window.sport, this.value);
        });

        document.getElementById("reset-bids").addEventListener("click", function() {
            GM_setValue("bids"+window.sport, "[]")
            bids = new Map(JSON.parse(GM_getValue("bids"+window.sport, "[]")));
            window.location.reload();
        });


    }
    //Profile
    async function profilePage() {
        let h2hMax = false
        let h2h12 = false
        let link = document.querySelector('a[href*="p=challenges&challenge-tid="]');
        if (link) {
            let href = link.getAttribute("href");
            let params = new URLSearchParams(href.split("?")[1]);
            let rivaltid = params.get("challenge-tid");

            let urlParams = new URLSearchParams(window.location.search)
            if (urlParams.has('uid')) {
                h2hMax = await fetchH2HMatches(rivaltid, "max")
                if (h2hMax) {
                    h2h12 = await fetchH2HMatches(rivaltid, "2")
                }
            }
        }

        let elems = document.getElementsByClassName("flex-wrap");
        let tables = elems[0].getElementsByTagName("table");
        let segundoTr = tables[1].rows[0]
        let username = segundoTr.cells[1].innerText
        let html = '<fieldset class="grouping"><legend>ELO Data</legend><div id=streakAndCupInfo></div></fieldset>'
        elems[0].insertAdjacentHTML("afterend", html);

        let divToInserT = document.getElementById("streakAndCupInfo")
        let clase = "loader-" + window.sport
        divToInserT.innerHTML =
            "<br>" +
            "<div style='text-align:center;'>" +
            "<div id='hp_loader' style='width:50%; margin:0 auto;'>" +
            "<div style='text-align:center;'><b>Loading...</b></div>" +
            "<div id='loader' class='" + clase + "' style='height:25px;'></div>" +
            "</div>" +
            "</div>" + divToInserT.innerHTML;
        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_detailed_teams.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + "&username=" + username,
            headers: {
                "Content-Type": "application/json"
            },
            onerror: function () {
                notifySnackBarError("Detailed Teams");
            },
            onload: function (response) {
                let jsonResponse = JSON.parse(response.responseText);
                let aux = jsonResponse["username"]
                let top = "TOP 11"
                let team_id = jsonResponse["username"]
                let team_name = jsonResponse["team_name"]

                if (window.sport === "hockey") {
                    top = "TOP 21"
                }

                getDeviceFormat()
                let teamTable = '<div style="width:100%; display: block;justify-content: center;align-items: center;max-height: 100%; text-align: center;">'
                let style = "max-width: 100%; overflow-x: auto; display: block; width:100%;"
                if (window.stx_device === "computer") {
                    style = "margin: 0 auto; text-align: center;"
                }
                teamTable += '<table class="matchValuesTable" style="' + style + '"><thead><tr>'
                teamTable += '<th id=thTransparent0 style="background-color:transparent; border:0;"></th>'
                teamTable += '<th style="border-top-left-radius: 5px;">Value</th><th>LM Value</th>'
                teamTable += '<th>Tranfers Cost</th>'
                teamTable += '<th>LM Tranfers Cost</th>'
                teamTable += '<th >' + top + '</th><th>ELO</th>'
                teamTable += '<th>ELO Pos</th>'
                teamTable += '<th>Age</th>'
                teamTable += '<th>Salary</th>'
                teamTable += '<th>Players</th>'
                teamTable += '<th style="border-top-right-radius: 5px;"></th>'
                teamTable += '</tr></thead><tbody>'
                let valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor']))
                let valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSenior']))
                let valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11']))
                let elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo']))
                let edad = Number.parseFloat(jsonResponse[aux]['edad']).toFixed(2)
                let salario = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['salario']))
                let numJugs = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['numJugadores']))
                let cost = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['transfer_value']))
                let costLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['tmvalueSenior']))
                let bgcolor="white"
                teamTable += '<tr><th style="border-top-left-radius: 5px;">Senior</th>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valorLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + cost + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + costLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor11 + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + elo + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + jsonResponse[aux]['elo_pos'] + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + edad + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + salario + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + numJugs + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="cursor:pointer;" id="seniorButton" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'


                teamTable += '</td></tr>'

                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor23']))
                valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSUB23']))
                valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11_23']))
                elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo23']))
                edad = Number.parseFloat(jsonResponse[aux]['age23']).toFixed(2)
                salario = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['salary23']))
                numJugs = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['players23']))
                cost = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['transfer_value23']))
                costLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['tmvalueSUB23']))
                teamTable += '<tr><th>U23</th>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valorLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + cost + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + costLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor11 + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + elo + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + jsonResponse[aux]['elo23_pos'] + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + edad + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + salario + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + numJugs + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="cursor:pointer;" id="sub23Button" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'
                teamTable += '</td></tr>'



                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor21']))
                valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSUB21']))
                valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11_21']))
                elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo21']))
                edad = Number.parseFloat(jsonResponse[aux]['age21']).toFixed(2)
                salario = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['salary21']))
                numJugs = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['players21']))
                cost = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['transfer_value21']))
                costLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['tmvalueSUB21']))
                teamTable += '<tr><th>U21</th>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valorLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + cost + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + costLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor11 + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + elo + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + jsonResponse[aux]['elo21_pos'] + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + edad + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + salario + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + numJugs + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="cursor:pointer;" id="sub21Button" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'
                teamTable += '</td></tr>'




                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor18']))
                valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSUB18']))
                valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11_18']))
                elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo18']))
                edad = Number.parseFloat(jsonResponse[aux]['age18']).toFixed(2)
                salario = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['salary18']))
                numJugs = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['players18']))
                teamTable += '<tr><th style="border-bottom-left-radius: 5px;">U18</th>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valor + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valorLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">0</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">0</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valor11 + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + elo + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + jsonResponse[aux]['elo18_pos'] + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + edad + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + salario + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + numJugs + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-radius: 0 0 10px 0; border-bottom:1px solid ' + GM_getValue("bg_native") + '; border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="cursor:pointer;" id="sub18Button" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'
                teamTable += '</td></tr>'
                teamTable += '<tr><td colspan=10>'
                teamTable += '<button class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native")
                teamTable += '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="eloHistoryButton"><i class="bi bi-clock-history"'
                teamTable += ' style="font-style:normal;"> ELO History</i></button>'


                if (h2h12) {
                    teamTable += ' <button class="btn-save" style="width:8.5em; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native")
                    teamTable += '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="h2hButton"><i class="bi bi-trophy-fill"'
                    teamTable += ' style="font-style:normal;"> H2H Matches</i></button>'
                }

                if ((!h2h12) && (h2hMax)) {
                    teamTable += "</br></br><div style='padding: 5px;display:flex;align-items:center;justify-content:center;font-weight:600;margin:0 auto;border-radius:4px;width:50%;background-color:#AD4039;color:" + GM_getValue("color_native") + ";gap:6px;'>";
                    teamTable += "<img alt='' src='https://statsxente.com/MZ1/View/Images/idea.png' width='15' height='15'/>";
                    teamTable += "<span>H2H matches found</span>";
                    teamTable += "</div>"
                }



                teamTable += '</tr>'
                teamTable += '</tbody></table></div>'


                let divToInserT = document.getElementById("streakAndCupInfo")
                divToInserT.innerHTML = teamTable + divToInserT.innerHTML



                let color = GM_getValue("bg_native")
                let darkerColor = darkenColor(color, 25);

                document.styleSheets[0].insertRule(
                    '.btn-save:hover { background-color: ' + darkerColor + ' !important; }',
                    document.styleSheets[0].cssRules.length
                );

                if (h2h12) {
                    document.getElementById("h2hButton").addEventListener('click', function () {
                        let link = `https://statsxente.com/MZ1/Functions/loadTeamsCompareData.php?idioma=${window.lang}&tid1=${GM_getValue(window.sport + "_team_id")}&sport=${window.sport}&tid2=${team_id}&type=all&range=12&senior=yes&sub23=yes&sub21=yes&sub18=yes&fecha_inicio=-1&fecha_fin=-1`
                        openWindow(link, 0.95, 1.25);
                    });
                }

                document.getElementById("eloHistoryButton").addEventListener('click', function () {
                    let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=elo_history&team_id=" + team_id + "&sport=" + window.sport
                    openWindow(link, 0.95, 1.25);
                });



                document.getElementById("seniorButton").addEventListener('click', function () {
                    let link = "https://www.statsxente.com/MZ1/Functions/tamper_teams_stats.php?team_id=" + team_id +
                        "&category=senior&elo_category=SENIOR&sport=" + window.sport + "&idioma=" + window.lang + "&team_name="
                        + team_name + "&divisa=" + GM_getValue("currency")
                    openWindow(link, 0.95, 1.25);
                });
                document.getElementById("sub23Button").addEventListener('click', function () {
                    let link = "https://www.statsxente.com/MZ1/Functions/tamper_teams_stats.php?team_id=" + team_id +
                        "&category=SUB23&elo_category=U23&sport=" + window.sport + "&idioma=" + window.lang + "&team_name="
                        + team_name + "&divisa=" + GM_getValue("currency")
                    openWindow(link, 0.95, 1.25);
                });

                document.getElementById("sub21Button").addEventListener('click', function () {
                    let link = "https://www.statsxente.com/MZ1/Functions/tamper_teams_stats.php?team_id=" + team_id +
                        "&category=SUB21&elo_category=U21&sport=" + window.sport + "&idioma=" + window.lang + "&team_name="
                        + team_name + "&divisa=" + GM_getValue("currency")
                    openWindow(link, 0.95, 1.25);
                });


                document.getElementById("sub18Button").addEventListener('click', function () {
                    let link = "https://www.statsxente.com/MZ1/Functions/tamper_teams_stats.php?team_id=" + team_id +
                        "&category=SUB18&elo_category=U18&sport=" + window.sport + "&idioma=" + window.lang + "&team_name="
                        + team_name + "&divisa=" + GM_getValue("currency")
                    openWindow(link, 0.95, 1.25);
                });



                const thElements = document.querySelectorAll('table.matchValuesTable th');
                thElements.forEach(th => {
                    th.style.backgroundColor = GM_getValue("bg_native");
                    th.style.color = GM_getValue("color_native");
                });
                document.getElementById("thTransparent0").style.backgroundColor = "transparent";

                if(document.getElementById("hp_loader")){document.getElementById("hp_loader").remove()}
            }
        });



    }
    //Seller info transfer market
    async function processTMPlayer(el) {
        //window.stx_device="mobile"
        try {
            ///CHECK DUPLICATES
            if (el.querySelector('[id*="hp_loader"]')?.innerHTML.trim()) {
                //el.querySelectorAll('[id*="hp_loader"]').forEach(el => el.remove());
                return;
            }

            let id_ = el.querySelector('span.player_id_span');
            let player_id = id_.textContent
            if(excludedPlayers.has(player_id)){
                el.style.display="none"
                return;
            };
            let divs = el.querySelectorAll('.floatRight.transfer-control-area');
            let divs_dark = divs[0].querySelectorAll('.box_dark');
            let tables = divs_dark[0].querySelectorAll('table');
            let trs = tables[0].querySelectorAll('tr');
            let tds = trs[2].querySelectorAll('td');
            let link = tds[1].querySelector('a');
            let href = link ? link.getAttribute('href') : null;
            let url = new URL(href, window.location.origin);
            let tid = url.searchParams.get('tid');
            let team_name = tds[1].textContent.trim()
            let names_ = el.querySelectorAll('.player_name');
            let player_name = names_[0].textContent.trim()

            let tasks = [];
            tasks.push(
                (!document.getElementById("card_" + player_id) && GM_getValue("transfersTaxFlag"))
                    ? getDataPlayerTM(player_id)
                    : null
            );
            tasks.push(
                (!document.getElementById("team_data_" + player_id) && GM_getValue("transfersSellerFlag"))
                    ? getTeamInfo(tid)
                    : null
            );
            if (GM_getValue("transfersSellerFlag")) {
                if (!document.getElementById("team_data_" + player_id)) {
                    divs_dark[0].style.height = "10em";
                    let loaderDiv = document.createElement('center');
                    loaderDiv.innerHTML = `
  <div id='hp_loader_${player_id}'>
    <div style='text-align:center;'><b>Loading...</b></div>
    <div id='loader' class='loader-${window.sport}' style='height:1em; width:50%;'></div>
  </div>
`;
                    divs_dark[0].appendChild(loaderDiv);

                }
            }

            let target
            //if (generation !== currentGeneration) return;
            if (GM_getValue("transfersTaxFlag")) {
                if (!document.getElementById("card_" + player_id)) {
                    let original = divs_dark[2];
                    target = original.cloneNode(true);
                    target.innerHTML = `<div style='text-align:center;'>
  <div id='hp_loader_card_${player_id}' style='width:100%; margin:0 auto;'>
    <div style='text-align:center;'><b>Loading...</b></div>
    <div id='loader' class='loader-${window.sport}' style='height:1em; width:50%; margin:0 auto;'></div>
  </div></div>
`;
                    target.style.height = "25%"
                    divs_dark[divs_dark.length - 1].after(target)

                }
            }
            if ((!GM_getValue("onlySinglePages")) && (GM_getValue("teamsFinancialMarket"))) {
                //await insertFinancialData(el)
                tasks.push(insertFinancialData(el))
            }

            const [player_data, jsonResponse] = await Promise.all(tasks);



            if((!document.getElementById("but_stx_notes_"+player_id))&&(!document.getElementById("but_stx_notes_"+player_id))){
                let tabla = divs_dark[0].querySelector('table');
                let primerTr = tabla.querySelector('tr');
                let segundoTd = primerTr.querySelectorAll('td')[3];
                let tdClonado = segundoTd.cloneNode(true);
                let tdClonado1 = segundoTd.cloneNode(true);

                let color = "#AD4039"
                if (notes.has(player_id)) {
                    color = "#4c9f34"
                }

                let stx_notes= `<span id="but_stx_notes_${player_id}" class="player_icon_placeholder bid_button" style='cursor:pointer;"'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i id="icon_stx_notes_${player_id}" class="fa-duotone fa-note-sticky compare-icon" style="color: ${color};"></i>
</span>
<span class="player_icon_text"></span></span></a></span>
`
                let stx_exclude= `<span id="but_stx_exclude_${player_id}" class="player_icon_placeholder bid_button" style='cursor:pointer;'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i class="fa-duotone fa-trash compare-icon"></i>
</span>
<span class="player_icon_text"></span></span></a></span>
`

                if (window.stx_device === "computer") {
                    tdClonado.innerHTML=stx_notes
                    tdClonado1.innerHTML =stx_exclude

                    tdClonado1.className = "player_icon_placeholder training_graphs1 " + window.sport;
                }else{
                    el.querySelector('h2').innerHTML+='<div style="position: absolute; right: 0.25em; top: 50%; transform: translateY(-50%);">'+stx_notes+stx_exclude+"</div>";
                    el.querySelector('h2').style.position="relative"
                }



                tdClonado.className = "player_icon_placeholder training_graphs1 " + window.sport;



                let colorCampus="#787474"
                let title="Player has not attended a Training Camp this Season"
                if(player_data.campus){colorCampus="#FF9800"; title="Player has attended a Training Camp this Season"}

                let tdClonado2 = segundoTd.cloneNode(true);
                tdClonado2.innerHTML = `<span class="player_icon_placeholder bid_button" style='cursor:pointer;' title="${title}">
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i class="fa-duotone fa-traffic-cone compare-icon" style="color: ${colorCampus};"></i>
</span>
<span class="player_icon_text"></span></span></a></span>`
                tdClonado2.className = "player_icon_placeholder training_graphs1 " + window.sport;
                let tdClonado3=""
                if (GM_getValue("playerPrice")) {
                    tdClonado3 = segundoTd.cloneNode(true);
                    tdClonado3.innerHTML = `<span id="but_stx_prices_${player_id}" class="player_icon_placeholder bid_button" style='cursor:pointer;' >
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i class="fa-duotone fa-circle-dollar compare-icon" style="color: #AD4039;"></i>
</span>
<span class="player_icon_text"></span></span></a></span>`
                    tdClonado3.className = "player_icon_placeholder training_graphs1 " + window.sport;
                    tdClonado3.style.paddingLeft="0.55em"
                }

                tdClonado.style.paddingLeft="0.25em"
                tdClonado2.style.paddingLeft="0.45em"
                if (GM_getValue("playerPrice")) {

                    segundoTd.after(tdClonado3);
                }
                segundoTd.after(tdClonado2);

                if (window.stx_device === "computer") {
                    segundoTd.after(tdClonado);
                    segundoTd.after(tdClonado1);

                }else{

                    document.getElementById("but_stx_exclude_"+player_id).style.marginBottom="0.25em"
                    document.getElementById("but_stx_notes_"+player_id).style.marginBottom="0.25em"
                }



                document.getElementById("but_stx_exclude_"+player_id).addEventListener('click', function () {
                    let enlace = el.querySelector('a[href^="/?p=team&tid="]');
                    let teamName = enlace ? enlace.textContent.trim() : null;

                    let enlace1 = el.querySelector('img[src*="/img/flags/15"]');
                    let country = enlace1.getAttribute('src').match(/([a-z]{2})\.png$/i)[1];

                    if (!excludedPlayers.has(player_id)) {
                        excludedPlayers.set(player_id, {
                            playerName: el.querySelector('.player_name').textContent,
                            teamName: teamName,
                            country: country,
                            date: Date.now()
                        });
                    }
                    GM_setValue("excludedPlayers_" + window.sport,JSON.stringify([...excludedPlayers]));
                    el.classList.add('fade-out-player-excluded');
                    el.addEventListener('transitionend', () => {
                        el.style.display = 'none';
                    }, { once: true });
                });


                document.getElementById("but_stx_notes_"+player_id).addEventListener('click', function () {

                    let enlace = el.querySelector('a[href^="/?p=team&tid="]');
                    let teamName = enlace ? enlace.textContent.trim() : null;

                    let enlace1 = el.querySelector('img[src*="/img/flags/15"]');
                    let country = enlace1.getAttribute('src').match(/([a-z]{2})\.png$/i)[1];


                    injectPlayerNoteModal(player_id,el.querySelector('.player_name').textContent,country)


                });

                if (GM_getValue("playerPrice")) {
                    document.getElementById("but_stx_prices_"+player_id).addEventListener('click', function () {

                        const spans = [...el.getElementsByClassName('skillval')].filter(el => el.classList.length === 1)
                        let textos = [];
                        if(window.sport=="soccer"){
                            for (let i = 0; i < spans.length-1; i++) {
                                let span=spans[i].querySelector("span")
                                textos.push(span.textContent.trim());
                            }
                        }else{
                            for (let i = 1; i < spans.length; i++) {
                                let span=spans[i].querySelector("span")
                                textos.push(span.textContent.trim());
                            }

                        }
                        let resultado = textos.join(',');

                        let url="https://statsxente.com/MZ1/View/marketPriceAnalysis.php?currency=" + GM_getValue("currency","EUR")+"&l="+window.lang+"&sport="+window.sport+"&distance="+document.getElementById("marketDistance").value+"&skills="+resultado
                        openWindow(url, 0.95, 1.25);
                    });

                }

            }
            //DIVISION DATA
            //if (generation !== currentGeneration) return;
            if (GM_getValue("transfersSellerFlag")) {
                if (!document.getElementById("team_data_" + player_id)) {




                    //let jsonResponse = await getTeamInfo(tid)


                    let clonedRow = trs[2].cloneNode(true);
                    let clonedRow1 = trs[2].cloneNode(true);
                    let tdsClone = clonedRow.querySelectorAll('td');
                    tdsClone[0].textContent = "Division";
                    tdsClone[1].innerHTML = `<a href="?p=league&type=senior&sid=${jsonResponse['league_id']}" target="_blank">${jsonResponse['league_name']}</a> (${jsonResponse['pos']}º - ${jsonResponse['points']} pts)`;
                    tdsClone[1].style.fontWeight = "bold";
                    let tdsClone1 = clonedRow1.querySelectorAll('td');
                    tdsClone1[0].textContent = "Username";
                    tdsClone1[1].innerHTML = `
                <div id="team_data_${player_id}" style="display:flex; align-items:center; gap:5px; font-weight:bold;">
                    <a href="/?p=profile&uid=${jsonResponse['user_id']}" target="_blank">${jsonResponse['username']}</a>
                    <img alt='' src="nocache-952/img/flags/15/${jsonResponse['countryCode']}.png" width="15" height="15">
                </div>
            `;
                    trs[2].before(clonedRow1);
                    trs[2].after(clonedRow);
                    if (document.getElementById("hp_loader_" + player_id)) {
                        document.getElementById("hp_loader_" + player_id).remove()
                    }
                    if (window.stx_device === "computer") {
                        divs_dark[0].style.height = "9em";
                    } else {
                        divs_dark[0].style.height = "9em";
                    }

                }
            }

            ///BOTON
            //if (generation !== currentGeneration) return;
            if (!divs_dark[1].querySelector("#but_stx_" + player_id)) {
                let container1 = divs_dark[1];
                let table1 = container1.querySelector('table');
                let firstRow1 = table1.querySelector('tr');
                let tds11 = firstRow1.querySelectorAll('td');
                let secondTd11 = tds11[4];
                let span11 = secondTd11.querySelector('span');
                let newSpan = document.createElement('span');
                newSpan.innerHTML = `<span id="but_stx_${player_id}" class="player_icon_placeholder" style="padding-left:3px;"><a href="#"
            title="Stats Xente" class="player_icon">
            <span class="player_icon_wrapper"><span class="player_icon_image"
            style="background-image: url('https://www.statsxente.com/MZ1/View/Images/main_icon_mini.png');
            width: 21px; height: 18px; background-size: auto;z-index: 0;"></span><span class="player_icon_text"></span></span></a></span>`
                newSpan.className = "player_icon_placeholder training_graphs1 " + window.sport;
                span11.after(newSpan);


                if (GM_getValue("transfersPlayerCompare")) {
                    let newSpan1 = document.createElement('span');
                    newSpan1.innerHTML = `<span id="but_stx_compare_${player_id}" class="player_icon_placeholder bid_button" style='cursor:pointer;'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i class="fa-duotone fa-scale-balanced compare-icon"></i>
</span>
<span class="player_icon_text"></span></span></a></span>
`
                    newSpan1.className = "player_icon_placeholder training_graphs1 " + window.sport;
                    span11.after(newSpan1);





                    if (divs_dark[1].querySelector("#but_stx_compare_" + player_id)) {
                        (function (currentId, el) {
                            el.querySelector("#but_stx_compare_" + currentId).addEventListener('click', async function (e) {
                                if (!document.getElementById("comparing_players")) { return; }
                                let skillsTable = el.querySelector('table.player_skills.player_skills_transfer');
                                let clase = "loader-" + window.sport
                                let txtToInsert =
                                    "<div style='text-align:center;'>" +
                                    "<div id='hp_loader_comparing" + currentId + "' style='width:50%; margin:0 auto;'>" +
                                    "<div style='text-align:center;'><b>Loading...</b></div>" +
                                    "<div id='loader' class='" + clase + "' style='height:15px;'></div>" +
                                    "</div>" +
                                    "</div>";

                                skillsTable.insertAdjacentHTML('afterend', txtToInsert);
                                e.preventDefault();
                                e.stopPropagation();
                                if (document.getElementById("player_comparing_" + currentId)) { document.getElementById("player_comparing_" + currentId).remove() }
                                let actual_id = document.getElementById("comparing_players").value
                                // try{
                                let test = await fetchPlayerTableSkills("https://www.managerzone.com/?p=players&pid=" + actual_id);
                                let skillsTablePlayer = test.querySelector('table.player_skills.player_skills_responsive');
                                let tableData
                                let tds = skillsTablePlayer.querySelectorAll("td.skillval");

                                let edad = 0, valor = 0, salario = 0, skillsTotal = 0, season = 0

                                let table = test.querySelector(".dg_playerview_info." + window.sport + " table");

                                let tr = table.querySelectorAll("tr")[0];
                                let td = tr.querySelectorAll("td")[0];
                                let strong = td.querySelector("strong");
                                edad = strong ? strong.textContent.trim() : null;


                                let trs = table.querySelectorAll("tr");
                                let start = 4;
                                let maxChecks = 5;
                                let index = 4;
                                for (let i = start; i < trs.length && i < start + maxChecks; i++) {
                                    let tr = trs[i];
                                    if (tr && tr.textContent.includes(GM_getValue("currency")) && !tr.querySelector('img')) {
                                        break;
                                    }
                                    index++
                                }

                                tr = table.querySelectorAll("tr")[index];
                                td = tr.querySelectorAll("td")[0];
                                let span = td.querySelector("span");
                                valor = span ? span.textContent.trim() : null;
                                valor = valor.replace(GM_getValue("currency"), "")
                                valor = valor.replace(/\s+/g, '');
                                valor = formatNum(valor)
                                index++

                                tr = table.querySelectorAll("tr")[index];
                                if (tr.innerHTML.includes(GM_getValue("currency"))) {
                                    td = tr.querySelectorAll("td")[0];
                                    span = td.querySelector("span");
                                    salario = span ? span.textContent.trim() : null;
                                    salario = salario.replace(GM_getValue("currency"), "")
                                    salario = salario.replace(/\s+/g, '');
                                    salario = formatNum(salario)
                                } else {
                                    salario = "Youth"
                                }
                                index++;
                                tr = table.querySelectorAll("tr")[index];
                                td = tr.querySelectorAll("td")[0];
                                span = td.querySelector("span.bold");
                                skillsTotal = span ? span.textContent.trim() : null;

                                tr = table.querySelectorAll("tr")[2];
                                td = tr.querySelectorAll("td")[0];
                                strong = td.querySelector("strong");
                                season = strong ? strong.textContent.trim() : null;
                                let icon = "fa-hockey-puck"
                                if (window.sport == "soccer") {
                                    icon = "fa-futbol"
                                }

                                tableData = skillsTablePlayer.outerHTML




                                let font_size = "12px"
                                let bg = "#f7f6f2"
                                const infoGrid = `

<div style="padding:4px 4px 6px;font-family:sans-serif;">
  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;">

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-user"></i>
      <span style="font-size:11px;color:#AD4039;">Age</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${edad} (S:${season})</span>
    </div>


    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid ${icon}"></i>
      <span style="font-size:11px;color:#AD4039;">Skills Total</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${skillsTotal}</span>
    </div>

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-chart-line"></i>
      <span style="font-size:11px;color:#AD4039;">Value</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${valor}</span>
    </div>

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-coins"></i>
      <span style="font-size:11px;color:#AD4039;">Salary</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${salario}</span>
    </div>

  </div>
</div>`;

                                let playerName = test.querySelector('span.player_name');
                                let txt = "<div id='player_comparing_" + currentId + "' style='margin: 0 auto;'>"
                                txt += "<h2 style='margin-bottom: 1px; text-align: center; color:" + GM_getValue("color_native") + "; background-color: " + GM_getValue("bg_native") + "; border-radius:5px; text-shadow: 1px 1px black;'>"
                                txt += playerName.textContent + "</h2>"
                                txt += infoGrid
                                txt += tableData + "</div>"
                                skillsTable.insertAdjacentHTML('afterend', txt);
                                document.getElementById("hp_loader_comparing" + currentId).remove()
                                if(document.getElementById("loader")){
                                    document.getElementById("loader").remove()
                                }


                                //if (document.getElementById("stxc_colorize_skills_mobile_transfers")) { document.getElementById("stxc_colorize_skills_mobile_transfers").click() }

                            });
                        })(player_id, el);

                    }

                }



                if (GM_getValue("telegramNotifications")) {
                    let color = "#AD4039"
                    let flagDelete = false
                    let status = "insert"
                    if (storedMonitors[player_id] !== undefined) {
                        color = "#4c9f34"
                        flagDelete = true
                        status = "delete"
                    }


                    let newSpan2 = document.createElement('span');
                    newSpan2.innerHTML = `<span id="but_stx_monitor_${player_id}" class="player_icon_placeholder bid_button" style='cursor:pointer;'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i id="player_icon_${player_id}" data-status="${status}" class="fa-brands fa-telegram" style="color: ${color};"></i>
</span>
<span class="player_icon_text"></span></span></a></span>
`
                    newSpan2.className = "player_icon_placeholder training_graphs1 " + window.sport;
                    span11.after(newSpan2);


                    if (divs_dark[1].querySelector("#but_stx_monitor_" + player_id)) {
                        (function (currentId, currentTeamId, currentSport, lang, team_name, player_name) {
                            el.querySelector("#but_stx_monitor_" + currentId).addEventListener('click', async function (e) {
                                let flagDelete = false
                                if (document.getElementById("player_icon_" + currentId).dataset.status === "delete") {
                                    flagDelete = true
                                }


                                if (!flagDelete) {
                                    const html = `
    <div id="tmstx-overlay">
      <div id="tmstx-modal">
        <button id="tmstx-close-btn" aria-label="Cerrar">&#x2715;</button>
        <h3>Configure Monitorings</h3>

        <div class="tmstx-checkbox-row">
          <input type="checkbox" id="tmstx-chk-own-player" name="own-player" />
          <label for="tmstx-chk-own-player">Own player</label>
        </div>

        <div class="tmstx-checkbox-row">
          <input type="checkbox" id="tmstx-chk-outbids" name="outbids" />
          <label for="tmstx-chk-outbids">Outbids</label>
        </div>

        <div class="tmstx-checkbox-row">
          <input type="checkbox" id="tmstx-chk-deadline" name="deadline" />
          <label for="tmstx-chk-deadline">Deadline</label>
          <select id="deadline_minutes" class="statsxente" style="background-color:${GM_getValue("bg_native")};
          padding: 6px 3px;
          border-radius: 3px;
          width: 9em;
          border-color:${GM_getValue("bg_native")};
          color: ${GM_getValue("color_native")}
          font-family: Roboto;
          font-weight: bold;
          font-size: revert;">
           <option value="15">15 Minutes</option>
           <option value="30">30 Minutes</option>
           <option value="60">60 Minutes</option>
          </select>
        </div>

        <button id="tmstx-create-btn">Create</button>
      </div>
    </div>
  `;

                                    document.body.insertAdjacentHTML('beforeend', html);
                                    let overlay = document.getElementById('tmstx-overlay');
                                    overlay.classList.add('open');
                                    document.getElementById('tmstx-close-btn').addEventListener('click', () =>
                                        document.body.removeChild(overlay)
                                    );

                                    overlay.addEventListener('click', (e) => {
                                        if (e.target === overlay) document.body.removeChild(overlay);
                                    });

                                    document.getElementById('tmstx-create-btn').addEventListener('click', async () => {

                                        let clase = "loader-" + window.sport
                                        var txtToInsert =
                                            "<div style='text-align:center;'>" +
                                            "<div id='hp_loader_monitor" + currentId + "' style='width:50%; margin:0 auto;'>" +
                                            "<div style='text-align:center;'><b>Loading...</b></div>" +
                                            "<div id='loader' class='" + clase + "' style='height:15px;'></div>" +
                                            "</div>" +
                                            "</div>";

                                        document.getElementById('tmstx-create-btn').insertAdjacentHTML('beforebegin', txtToInsert);

                                        let urlMonitor = "https://statsxente.com/MZ1/Functions/tamper_monitor.php?type=insert&sport=" + currentSport
                                            + "&player_id=" + currentId + "&team_id=" + currentTeamId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency")
                                            + "&team_name=" + encodeURIComponent(team_name) + "&player_name=" + encodeURIComponent(player_name)
                                            + "&outbid=" + document.getElementById("tmstx-chk-outbids").checked + "&own=" + document.getElementById("tmstx-chk-own-player").checked
                                            + "&deadline=" + document.getElementById("tmstx-chk-deadline").checked + "&deadline_minutes=" + document.getElementById("deadline_minutes").value
                                        document.getElementById("player_icon_" + currentId).style.color = "#4c9f34"
                                        document.getElementById("player_icon_" + currentId).dataset.status = "delete"
                                        let responseMonitor = await insertPlayerMonitor(urlMonitor)
                                        document.body.removeChild(overlay)
                                        notifySnackBar(responseMonitor["status_code"], responseMonitor["msg"]);

                                    });

                                } else {

                                    let urlMonitor = "https://statsxente.com/MZ1/Functions/tamper_monitor.php?type=delete&sport=" + currentSport
                                        + "&player_id=" + currentId + "&chat_id=" + telegramChatId
                                    document.getElementById("player_icon_" + currentId).style.color = "#AD4039"
                                    document.getElementById("player_icon_" + currentId).dataset.status = "insert"
                                    let responseMonitor = await insertPlayerMonitor(urlMonitor)
                                    notifySnackBar(responseMonitor["status_code"], responseMonitor["msg"]);

                                }

                            });
                        })(player_id, GM_getValue(window.sport + "_team_id"), window.sport, window.lang, team_name, player_name);

                    }
                }




                if (divs_dark[1].querySelector("#but_stx_" + player_id)) {
                    (function (currentId, currentTeamId, currentSport, lang, team_name, player_name) {
                        el.querySelector("#but_stx_" + currentId).addEventListener('click', function (e) {
                            e.preventDefault();
                            e.stopPropagation();
                            let link = "https://statsxente.com/MZ1/Functions/tamper_player_stats.php?sport=" + currentSport
                                + "&player_id=" + currentId + "&team_id=" + currentTeamId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency")
                                + "&team_name=" + encodeURIComponent(team_name) + "&player_name=" + encodeURIComponent(player_name)
                            openWindow(link, 0.95, 1.25);
                        });
                    })(player_id, tid, window.sport, window.lang, team_name, player_name);

                }


            }


            //if (generation !== currentGeneration) return;
            if (GM_getValue("transfersTaxFlag")) {
                //let original = divs_dark[2];
                if (!document.getElementById("card_" + player_id)) {
                    let rows2 = divs_dark[0].querySelectorAll('tr');
                    let targetRow = Array.from(rows2)
                        .slice(2)
                        .find(row => row.textContent.includes(GM_getValue("currency")));
                    let base_price = targetRow
                        ?.querySelectorAll('td')[1]
                        ?.textContent
                        ?.trim();
                    base_price = base_price.replace(/\s/g, "").replace(GM_getValue("currency"), "");
                    let fee = base_price * 0.0125
                    if (fee < 101) fee = 101
                    if (fee > 5000) fee = 5000



                    target.style.height = "100%"
                    target.style.backgroundColor = "transparent"
                    target.style.border = "0px"
                    target.style.padding = "0px"
                    target.id = "card_" + player_id

                    let table1 = divs_dark[1].querySelector('table');
                    let rows1 = table1.querySelectorAll('tr');
                    let innerTable = rows1[0].querySelector('table');
                    rows1 = innerTable.querySelectorAll('tr');
                    let venta = parseFloat(rows1[0].querySelectorAll('td')[1].textContent.replace(/\s/g, "").replace(GM_getValue("currency"), ""));
                    let tax_rate = 1
                    if (player_data['purchase_price'] === 0) {
                        let age = player_data['age']
                        if (age <= 20) {
                            tax_rate = 0.20
                        }
                        if (age <= 19) {
                            tax_rate = 0.25
                        }
                        if (age > 20) {
                            tax_rate = 0.15
                        }

                    } else {
                        let days = player_data['days']
                        if (days <= 70) {
                            tax_rate = 0.50
                        }
                        if (days <= 28) {
                            tax_rate = 0.95
                        }
                        if (days > 70) {
                            tax_rate = 0.15
                        }


                    }

                    let compra = player_data['purchase_price']
                    if (compra === 0) { compra = player_data['value'] }

                    let tax = (venta - compra) * tax_rate
                    if (tax < 0) { tax = 0 }
                    let profit = (venta - player_data['purchase_price']) - fee - tax
                    let gross_profit = venta - tax - fee

                    if (profit < 0) {
                        gross_profit = venta - fee
                    }
                    if (!('salary' in player_data)) {
                        player_data.salary = 0;
                    }
                    target.innerHTML = renderTaxBoxes(Math.round(fee), player_data['purchase_price'], venta, player_data['days'], Math.round(tax), Math.round(tax + fee), Math.round(profit),
                        tax_rate, Math.round(gross_profit), player_data['value'], player_data['salary']);
                }
            }

//

            ///INSERT TRAINING PERCENTAGES ON MARKET
            if(GM_getValue("trainingProgresTransfersPage")){
                el.querySelectorAll('table.player_skills.player_skills_transfer').forEach(t => {
                    t.style.width = (t.offsetWidth * 1.10) + 'px';
                });
                await trainingPercentagesOnTransfersPage(el)
            }

            ///CHECK DUPLICATES
            el.querySelectorAll('[id*="hp_loader"]').forEach(el => el.remove());
        } catch (error) {
            el.querySelectorAll('[id*="hp_loader"]').forEach(el => el.remove());
            console.error(error);
        }


    }
    //Training percentages on players page
    async function trainingPercentagesOnPlayersPage(){
        skillIndex = await trainingSkillsIndex()
        if( document.getElementById('players_container')){
            let container = document.getElementById('players_container');
            container.style.width = container.getBoundingClientRect().width * 1.15 + 'px';
        }

        const fmt = new Intl.NumberFormat(window.userLocal, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        let key="green"
        let bg_color = '#5d7f13';

        const puckSvg = `<svg viewBox="0 0 24 24" style="height:1em;vertical-align:middle" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 10v5c0 2 4 4 9 4s9-2 9-4v-5z" fill="#222"/>
  <ellipse cx="12" cy="10" rx="9" ry="4" fill="#444"/>
</svg>`;
        const sportIcons = {
            soccer: '⚽',
            hockey:  puckSvg
        };

        const buildBarOnPlayersPage = (percent, days, bg_color, display = '', gained = false) => `
      <div class="stx-progress-bar" style="background-color: #928b8b !important;${display === 'none' ? ' display: none;' : ''}${gained ? ' animation: stx-blink 1s infinite;' : ''}">
        <span class="stx-progress-label">${gained ? (sportIcons[window.sport] ?? '⚽') : `${fmt.format(Number.parseFloat(percent))}% (${Math.ceil(days)})`}</span>
        <div class="stx-progress-fill" style="width: ${gained ? 100 : percent}%; background-color:${bg_color} !important;"></div>
      </div>
    `;
        let limit_index=13
        if(window.sport=="hockey"){
            limit_index=11
        }

        let processPlayerTrainingHistory = async (jug) => {

            if (!document.getElementById('stx-blink-style')) {
                const st = document.createElement('style');
                st.id = 'stx-blink-style';
                st.textContent = '@keyframes stx-blink { 50% { opacity: 0.2; } }';
                document.head.appendChild(st);
            }

            let green_bg="#217fc4"
            if(window.sport=="soccer"){green_bg="#5d7f13"}
            let index = 1;
            let contSkip = 0;
            let playerId = jug.querySelector('.player_id_span').textContent.trim();
            let data = await getTrainingHistory(playerId);
            jug.querySelectorAll('.skill_exact_wrapper.clearfix').forEach(el => {
                let gained=false
                let display = "inline-block";
                if (window.stx_device === "computer") {
                    display = "block"
                }
                let key, bg_color;
                if ((window.sport == "hockey") && (contSkip == 0)) { contSkip++; el.style.display="none"; return; }
                let skill_name = skillIndex.get(index);
                let prevTd = el.parentNode.previousElementSibling;
                let isMaxed = !!prevTd?.querySelector('.maxed');
                if (data.get(skill_name)?.["red"]?.last_time > 0) {
                    key = "red"; bg_color = "#d04747";
                } else {
                    key = "green"; bg_color = green_bg;
                }
                let entry = data.get(skill_name)?.[key];
                if (!entry) return;

                el.parentNode.style.width = "7em";
                if (window.stx_device === "mobile") {
                    el.parentNode.style.width = "6em";
                }


                if (key == "green") {
                    if (isMaxed) entry.tp = 0;
                    if ((entry.last_time == 0)&&(entry.td==0)) entry.tp = 0;
                }


                let inicioHoy = new Date(); inicioHoy.setHours(0, 0, 0, 0);
                let finHoy = new Date(); finHoy.setHours(23, 59, 59, 999);

                if ((entry.tp >= 99.99) && (entry.td == 0) && (key == "green")
                    && (entry.last_time >= inicioHoy.getTime())
                    && (entry.last_time <= finHoy.getTime())) { gained = true }


                if((entry.last_time < inicioHoy.getTime())&& (entry.td == 0)){
                    entry.tp = 0;
                }

                if (entry.tp == 0) { display = "none"; }
                el.outerHTML = buildBarOnPlayersPage(entry.tp, entry.td, bg_color, display,gained);
                index++;
                if(index>limit_index){index=1}
            });
        };
        let players = [...document.querySelectorAll('.playerContainer')];
        let CHUNK = 5;
        for (let i = 0; i < players.length; i += CHUNK) {
            await Promise.all(players.slice(i, i + CHUNK).map(processPlayerTrainingHistory));
        }
        if (window.stx_device === "mobile") {
            document.querySelectorAll('.stx-progress-label').forEach(l => l.style.fontSize = '0.75em');
            document.querySelectorAll('.pp-3-1').forEach(el => el.remove());
        }
    }
    //Training percentages on transfers page
    async function trainingPercentagesOnTransfersPage(player){
        const fmt = new Intl.NumberFormat(window.userLocal, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        let key="green"
        let bg_color = '#5d7f13';

        const puckSvg = `<svg viewBox="0 0 24 24" style="height:1em;vertical-align:middle" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 10v5c0 2 4 4 9 4s9-2 9-4v-5z" fill="#222"/>
  <ellipse cx="12" cy="10" rx="9" ry="4" fill="#444"/>
</svg>`;
        const sportIcons = {
            soccer: '⚽',
            hockey:  puckSvg
        };

        const buildBar = (percent, days, bg_color, display = '', gained = false) => `
      <div class="stx-progress-bar" style="background-color: #928b8b !important;${display === 'none' ? ' display: none;' : ''}${gained ? ' animation: stx-blink 1s infinite;' : ''}">
        <span class="stx-progress-label">${gained ? (sportIcons[window.sport] ?? '⚽') : `${fmt.format(Number.parseFloat(percent))}% (${Math.ceil(days)})`}</span>
        <div class="stx-progress-fill" style="width: ${gained ? 100 : percent}%; background-color:${bg_color} !important;"></div>
      </div>
    `;


        let processPlayerTrainingHistoryOnTranfers = async (jug) => {
            if (!document.getElementById('stx-blink-style')) {
                const st = document.createElement('style');
                st.id = 'stx-blink-style';
                st.textContent = '@keyframes stx-blink { 50% { opacity: 0.2; } }';
                document.head.appendChild(st);
            }

            let green_bg="#217fc4"
            if(window.sport=="soccer"){green_bg="#5d7f13"}
            let index = 1;
            let contSkip = 0;
            let playerId = jug.querySelector('.player_id_span').textContent.trim();
            let data = await getTrainingHistory(playerId);
            jug.querySelectorAll('.skillval').forEach(el => {
                if (el.nextElementSibling?.tagName === 'TD') return;
                let gained=false
                let display = "block";
                let key, bg_color;
                if ((window.sport == "hockey") && (contSkip == 0)) { contSkip++; el.style.display="none"; return; }
                let skill_name = skillIndex.get(index);
                let isMaxed = !!el?.querySelector('.maxed');
                if (data.get(skill_name)?.["red"]?.last_time > 0) {
                    key = "red"; bg_color = "#d04747";
                } else {
                    key = "green"; bg_color = green_bg;
                }
                let entry = data.get(skill_name)?.[key];
                if (!entry) return;
                //el.parentNode.style.width = "7em";

                if (key == "green") {
                    if (isMaxed) entry.tp = 0;
                    if ((entry.last_time == 0)&&(entry.td==0)) entry.tp = 0;
                }


                let inicioHoy = new Date(); inicioHoy.setHours(0, 0, 0, 0);
                let finHoy = new Date(); finHoy.setHours(23, 59, 59, 999);

                if ((entry.tp >= 99.99) && (entry.td == 0) && (key == "green")
                    && (entry.last_time >= inicioHoy.getTime())
                    && (entry.last_time <= finHoy.getTime())) { gained = true }


                if((entry.last_time < inicioHoy.getTime())&& (entry.td == 0)){
                    entry.tp = 0;
                }

                if (entry.tp == 0) { display = "none"; }

                let clon = el.cloneNode(false); // false: copia el td y sus atributos, sin contenido
                clon.style.width="7em"
                clon.style.paddingLeft="0.5em"
                clon.className="skillval_stx"
                clon.innerHTML = buildBar(entry.tp, entry.td, bg_color, display,gained);
                el.after(clon);
                index++;
            });
        };
        await processPlayerTrainingHistoryOnTranfers(player);
    }
    async function addTeamInfoMarket() {

        if (document.querySelector(".player_loading_div") !== null) {
            return;
        }

        if (telegramChatId !== "") {
            let link = "https://statsxente.com/MZ1/Functions/tamper_monitor.php?sport=" + window.sport + "&chat_id=" + telegramChatId + "&type=get";
            storedMonitors = await getMonitors(link)

        }

        console.log("START")
        getDeviceFormat()
        skillIndex = await trainingSkillsIndex()
        ///CHECK DUPLICATES
        isRunning = false;
        if (isRunning) return;
        isRunning = true;
        await waitForElement('.playerContainer', 5000);
        //if (myGeneration !== currentGeneration) return;
        let elements = document.getElementById("players_container").querySelectorAll('.playerContainer')
        if (document.getElementById("players_container_stx")) {
            //document.querySelectorAll('[id^="team_data_"], [id^="card_"]').forEach(el => el.remove());
            elements = document.getElementById("players_container_stx").querySelectorAll('.playerContainer')

        }
        elements = Array.from(elements);
        const CHUNK_SIZE = 5

        for (let i = 0; i < elements.length; i += CHUNK_SIZE) {
            const chunk = elements.slice(i, i + CHUNK_SIZE);
            await Promise.allSettled(
                chunk.map(el => processTMPlayer(el).catch(err =>
                    console.error("Error procesando jugador:", err)
                ))
            );
        }

        GM_setValue("TMplayersData_" + window.sport, JSON.stringify([...playersCache]));
        GM_setValue("TMteamsData_" + window.sport, JSON.stringify([...teamCache]));
        isRunning = false;
        console.log("----END----")
    }
    //National Team Page
    function nationalTeamPage() {
        let tables = document.getElementById("ui-tabs-1").getElementsByTagName("table");
        let primerTd = tables[0].querySelector('tr:first-child td:first-child');
        let dataTable = primerTd.getElementsByTagName("table");
        let ntName = dataTable[0].querySelector('tr:first-child td:nth-child(2)');
        let clase = "loader-" + window.sport
        primerTd.innerHTML +=
            "</br>" +
            "<div id='hp_loader'>" +
            "<div style='text-align:center;'><b>Loading...</b></div>" +
            "<div id='loader' class='" + clase + "' style='height:25px'></div>" +
            "</div>";
        let national_team = ntName.innerText;
        national_team = national_team.replace("U21", "").trim();
        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_detailed_teams_nt.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + "&national_team=" + encodeURIComponent(national_team),
            headers: {
                "Content-Type": "application/json"
            },
            onerror: function () {
                notifySnackBarError("Detailed Teams");
            },
            onload: function (response) {

                let jsonResponse = JSON.parse(response.responseText);

                let aux = national_team

                let top = "TOP 11"

                if (window.sport === "hockey") {
                    top = "TOP 21"
                }

                getDeviceFormat()
                let teamTable = '<div style="overflow-x: auto; width:98%; display: block;justify-content: center;align-items: center;max-height: 100%; text-align: center;">'
                let style = "max-width: 100%; overflow-x: auto; display: block; width:50%;"
                if (window.stx_device === "computer") {
                    style = "width:90%;"
                }
                teamTable += '<table class="matchValuesTable" style="' + style + '"><thead><tr>'
                teamTable += '<th id=thTransparent0 style="background-color:transparent; border:0;"></th>'
                teamTable += '<th style="border-top-left-radius: 5px;">Value</th>'
                teamTable += '<th >' + top + '</th>'
                teamTable += '<th>Salary</th>'
                teamTable += '<th>Age</th>'
                teamTable += '<th style="border-top-right-radius: 5px;">Players</th>'
                teamTable += '</tr></thead><tbody>'

                let valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor']))
                let valorLM
                let valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11']))
                let elo
                let edad = Number.parseFloat(jsonResponse[aux]['edad']).toFixed(2)
                let salario = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['salario']))
                let numJugs = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['numJugadores']))
                teamTable += '<tr><th style="border-bottom-left-radius: 5px; border-top-left-radius: 5px;">Top Leagues</th><td style="border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valor + '</td>'
                teamTable += '<td style="border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valor11 + '</td>'
                teamTable += '<td style="border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + salario + '</td>'
                teamTable += '<td style="border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + edad + '</td>'
                teamTable += '<td style="border-bottom:1px solid ' + GM_getValue("bg_native") + ';border-right:1px solid ' + GM_getValue("bg_native") + ';">' + numJugs + '</td>'
                teamTable += '</tr>'
                teamTable += '</tbody></table>'

                //TABLA 2
                teamTable += '</br><table id=tableElo class="matchValuesTable" style="' + style + '"><thead><tr>'
                teamTable += '<th id=thTransparent1 style="background-color:red; border:0;"></th>'
                teamTable += '<th style="border-top-left-radius: 5px;">LM Value</th>'
                teamTable += '<th>ELO</th>'
                teamTable += '<th style="border-top-right-radius: 5px;">ELO Pos</th>'
                teamTable += '</tr></thead><tbody>'

                valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorLM']))
                elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo']))
                teamTable += '<tr><th style="border-top-left-radius: 5px;">Senior</th>'
                teamTable += '<td style=" ' + GM_getValue("bg_native") + ';">' + valorLM + '</td>'
                teamTable += '<td style="' + GM_getValue("bg_native") + ';">' + elo + '</td>'
                teamTable += '<td style="' + GM_getValue("bg_native") + '; border-right:1px solid ' + GM_getValue("bg_native") + ';">' + jsonResponse[aux]['elo_pos'] + '</td>'
                teamTable += '</tr>'


                teamTable += '</td></tr>'




                valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorLM21']))
                elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo21']))
                teamTable += '<tr><th style="border-bottom-left-radius: 5px;">U21</th>'
                teamTable += '<td style=" ' + GM_getValue("bg_native") + '; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valorLM + '</td>'
                teamTable += '<td style="' + GM_getValue("bg_native") + '; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + elo + '</td>'
                teamTable += '<td style="' + GM_getValue("bg_native") + '; border-bottom:1px solid ' + GM_getValue("bg_native") + '; border-right:1px solid ' + GM_getValue("bg_native") + ';">' + jsonResponse[aux]['elo21_pos'] + '</td>'
                teamTable += '</tr>'


                teamTable += '<tr><td colspan=10><span style="font-size:smaller;">The LM Value and ELO data refer to the national teams, while the other values are aggregates from the Top Division to Div1.3</span></td></tr>'
                teamTable += '<tr><td colspan=10>'
                teamTable += '<button class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native")
                teamTable += '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="eloHistoryButton"><i class="bi bi-clock-history"'
                teamTable += ' style="font-style:normal;"> ELO History</i></button>'


                teamTable += '&nbsp;<button class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native")
                teamTable += '; font-family: \'Roboto\'; font-weight:bold; font-size:revert; width:9em;" id="leaguesMapButton"><i class="bi bi-geo-alt"'
                teamTable += ' style="font-style:normal;"> Leagues Map</i></button>'

                teamTable += '&nbsp;<button class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native")
                teamTable += '; font-family: \'Roboto\'; font-weight:bold; font-size:revert; width:9em;" id="eloMapButton"><i class="bi bi-geo"'
                teamTable += ' style="font-style:normal;"> ELO Map</i></button>'

                teamTable += '</td></tr>'
                teamTable += '</tbody></table></div>'


                // let divToInserT=document.getElementById("streakAndCupInfo")
                let primerTd = tables[0].querySelector('tr:first-child td:first-child');
                primerTd.innerHTML += teamTable

                document.getElementById("hp_loader").remove()

                let color = GM_getValue("bg_native")
                let darkerColor = darkenColor(color, 25);

                document.styleSheets[0].insertRule(
                    '.btn-save:hover { background-color: ' + darkerColor + ' !important; }',
                    document.styleSheets[0].cssRules.length
                );


                document.getElementById("eloHistoryButton").addEventListener('click', function () {
                    let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=elo_history_nt&national_team=" + national_team + "&sport=" + window.sport
                    openWindow(link, 0.95, 1.25);
                });

                document.getElementById("leaguesMapButton").addEventListener('click', function () {
                    let path = "lecturaGraficoPaises"
                    if (window.sport === "hockey") {
                        path = "lecturaGraficoPaisesHockey"

                    }
                    let link = "https://statsxente.com/MZ1/Functions/" + path + ".php?tamper=yes&region=world&id=0&idioma=" + window.lang
                    openWindow(link, 0.95, 1.25);
                });


                document.getElementById("eloMapButton").addEventListener('click', function () {
                    let path = "lecturaGraficoPaises"
                    if (window.sport === "hockey") {
                        path = "lecturaGraficoPaisesHockey"

                    }
                    let link = "https://statsxente.com/MZ1/Functions/" + path + ".php?by_elo=yes&tamper=yes&region=world&id=0&idioma=" + window.lang
                    openWindow(link, 0.95, 1.25);
                });





                const thElements = document.querySelectorAll('table.matchValuesTable th');
                thElements.forEach(th => {
                    th.style.backgroundColor = GM_getValue("bg_native");
                    th.style.color = GM_getValue("color_native");
                });
                document.getElementById("thTransparent0").style.backgroundColor = "transparent";
                document.getElementById("thTransparent1").style.backgroundColor = "transparent";
            }
        });

    }
    function eloNationalPage() {
        let select = document.getElementById("cid");
        let national_team = select.options[select.selectedIndex].text;
        let enlaces = document.querySelectorAll('a[href*="p=match"]');
        let filtrados = Array.from(enlaces).filter(a =>
            /\b\d+\s*-\s*\d+\b/.test(a.textContent) && !a.querySelector("img")
        );



        const mapa = new Map();
        for (const a of filtrados) {
            const url = new URL(a.href);
            const mid = url.searchParams.get("mid");

            if (mid) {
                mapa.set(mid, a);

            }
        }

        const mids = Array.from(mapa.keys()); // todos los mid
        const query = mids.join(","); // "123,456,789"
        let url = `https://statsxente.com/MZ1/Functions/tamper_elo_change_matches.php?stx_u=${GM_getValue("stx_u","")}&type=${document.getElementById("type").value}&national_team=${encodeURIComponent(national_team)}&sport=${window.sport}&mids=${encodeURIComponent(query)}`;
        if (mids.length > 0) {
            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                headers: {
                    "Content-Type": "application/json"
                },
                onerror: function () {
                    notifySnackBarError("Teams");
                },
                onload: function (response) {
                    let changes = JSON.parse(response.responseText);

                    for (const [mid, a] of mapa) {


                        let change = new Intl.NumberFormat(window.userLocal, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        }).format(Number.parseFloat(changes[mid]))

                        let symbol = "";
                        let status = "down";
                        if (Number.parseFloat(changes[mid]) > 0) {
                            symbol = "+";
                            status = "up";
                        }

                        let txt = "</br><div id='showELOChange' style='display: flex; align-items: center; justify-content: center;'>" + symbol + change + "<img alt='' src='https://statsxente.com/MZ1/View/Images/" + status + ".png' width='10px' height='10px'/></div>";

                        a.closest("dd").insertAdjacentHTML("beforeend", txt)

                    }



                },
            });

        }

        url = `https://statsxente.com/MZ1/Functions/tamper_elo_values_nt.php?stx_u=${GM_getValue("stx_u","")}&type=${document.getElementById("type").value}&sport=${window.sport}`;
        GM_xmlhttpRequest({
            method: "GET",
            url: url,
            headers: {
                "Content-Type": "application/json"
            },
            onerror: function () {
                notifySnackBarError("Teams");
            },
            onload: function (response) {
                let elos = JSON.parse(response.responseText);
                let elementos = document.querySelectorAll(
                    ".home-team-column.flex-grow-1, .away-team-column.flex-grow-1"
                );
                let lista = Array.from(elementos);
                for (const el of lista) {
                    let as_ = el.querySelectorAll('a[href*="p=team"]');
                    let url = new URL(as_[0].href);
                    let tid = url.searchParams.get("tid");
                    let valor = 0;
                    if (elos[tid]) {
                        valor = new Intl.NumberFormat(window.userLocal).format(Number.parseFloat(elos[tid]).toFixed(0))
                    }

                    if (el.classList.contains("home-team-column")) {
                        el.innerHTML += "</br><span style='margin-right:5px;'>" + valor + "</span>";
                    } else {
                        el.innerHTML += "</br><span style='margin-left:5px;'>" + valor + "</span>";
                    }

                }





            },
        });


    }
    //Tactics resume
    function tactisResumeData() {
        tacticsMap.clear();
        let elements0 = document.querySelectorAll('.odd');
        let flagCount = true;
        let fechaFormateada = filter_initial_date
        elements0.forEach(element0 => {

            let ddDate = element0.previousElementSibling
            if ((ddDate) && (ddDate.classList.contains('group'))) {
                if ((document.getElementById("final_date_stx")) && ((document.getElementById("final_date_stx").value !== ""))) {
                    function parseDDMMYYYY(fechaStr) {
                        const [dd, mm, yyyy] = fechaStr.split('-');
                        return new Date(`${yyyy}-${mm}-${dd}T00:00:00`);
                    }

                    function parseYYYYMMDD(fechaStr) {
                        return new Date(`${fechaStr}T00:00:00`);
                    }

                    let fechaCompararStr = ddDate.innerText;
                    let fechaInicioStr = document.getElementById("initial_date_stx").value;
                    let fechaFinStr = document.getElementById("final_date_stx").value

                    let fechaComparar = parseDDMMYYYY(fechaCompararStr);
                    let fechaInicio = parseYYYYMMDD(fechaInicioStr);
                    let fechaFin = parseYYYYMMDD(fechaFinStr);



                    if (changeDates === true) {
                        let [dia, mes, anio] = fechaCompararStr.split("-");
                        fechaFormateada = `${anio}-${mes}-${dia}`;
                    }

                    if (changeDates === false) {
                        flagCount = fechaComparar >= fechaInicio && fechaComparar <= fechaFin;
                    }

                }


            }
            if (flagCount) {
                let score = element0.querySelectorAll(".bold.score-cell-wrapper.textCenter.flex-grow-0")
                if (score.length > 0) {
                    let isHome = false;
                    let tactics = element0.querySelectorAll(".gradientSunriseIcon");
                    let tactic_name = tactics[0].innerHTML
                    if (!tacticsMap.has(tactic_name)) {
                        tacticsMap.set(tactic_name, { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, diff: 0 });
                    }


                    let home = element0.querySelectorAll(".home-team-column.flex-grow-1");
                    let asHm = home[0].getElementsByTagName("a")
                    if (asHm[0].innerHTML.includes("<strong>")) {
                        isHome = true;
                    }
                    let as = score[0].getElementsByTagName("a");
                    let [homeGoals, awayGoals] = (as[1].innerText.split(" - ").map(Number))
                    if (isHome) {
                        if (homeGoals > awayGoals) {
                            let actualTactic = tacticsMap.get(tactic_name);
                            actualTactic.pj += 1;
                            actualTactic.g += 1;
                            actualTactic.gf += homeGoals;
                            actualTactic.gc += awayGoals;
                            tacticsMap.delete(tactic_name);
                            tacticsMap.set(tactic_name, actualTactic)
                        }

                        if (homeGoals < awayGoals) {
                            let actualTactic = tacticsMap.get(tactic_name);
                            actualTactic.pj += 1;
                            actualTactic.p += 1;
                            actualTactic.gf += homeGoals;
                            actualTactic.gc += awayGoals;
                            tacticsMap.delete(tactic_name);
                            tacticsMap.set(tactic_name, actualTactic)
                        }

                        if (homeGoals === awayGoals) {
                            let actualTactic = tacticsMap.get(tactic_name);
                            actualTactic.pj += 1;
                            actualTactic.e += 1;
                            actualTactic.gf += homeGoals;
                            actualTactic.gc += awayGoals;
                            tacticsMap.delete(tactic_name);
                            tacticsMap.set(tactic_name, actualTactic)
                        }
                    } else {


                        if (homeGoals > awayGoals) {
                            let actualTactic = tacticsMap.get(tactic_name);
                            actualTactic.pj += 1;
                            actualTactic.p += 1;
                            actualTactic.gf += awayGoals;
                            actualTactic.gc += homeGoals;
                            tacticsMap.delete(tactic_name);
                            tacticsMap.set(tactic_name, actualTactic)
                        }

                        if (homeGoals < awayGoals) {
                            let actualTactic = tacticsMap.get(tactic_name);
                            actualTactic.pj += 1;
                            actualTactic.g += 1;
                            actualTactic.gf += awayGoals;
                            actualTactic.gc += homeGoals;
                            tacticsMap.delete(tactic_name);
                            tacticsMap.set(tactic_name, actualTactic)
                        }

                        if (homeGoals === awayGoals) {
                            let actualTactic = tacticsMap.get(tactic_name);
                            actualTactic.pj += 1;
                            actualTactic.e += 1;
                            actualTactic.gf += awayGoals;
                            actualTactic.gc += homeGoals;
                            tacticsMap.delete(tactic_name);
                            tacticsMap.set(tactic_name, actualTactic)
                        }


                    }




                }
            }
        });

        let firstTactic = tacticsMap.keys().next().value;
        if (document.getElementById("changeTactic")) {
            firstTactic = document.getElementById("changeTactic").value;
        }
        if (document.getElementById("showMenu")) {
            document.getElementById("showMenu").remove()
        }
        tactisResultsResume(firstTactic)
        document.getElementById("initial_date_stx").value = fechaFormateada
    }
    function tactisResultsResume(actual_tactic) {
        let tables = document.getElementById("matches_sub_nav");
        let flag = false

        if (document.getElementById("selectDivTactic")) {
            document.getElementById("changeTactic").innerHTML = "";
            for (let key of tacticsMap.keys()) {
                let option = document.createElement("option");
                if (actual_tactic === key) {
                    option.selected = true;
                }
                option.value = key;
                option.textContent = key;
                document.getElementById("changeTactic").appendChild(option);
            }
        }


        let styleTable = " style='margin: 0 auto; display:none; text-align:center;'";
        let styleIcon = ""
        let styleSep = " style='display:none;'";
        if (GM_getValue("show_tactic_filter") === true) {
            styleTable = " style='margin: 0 auto; text-align:center;'";
            styleIcon = " active"
            styleSep = "style='padding-top:5px;'";
        }
        let txt = ""
        let insertEventListeners = false;
        if (!document.getElementById("moreInfo")) {

            txt += '<div id="moreInfo" class="expandable-icon' + styleIcon + '" style="margin: 0 auto; cursor:pointer; background-color:' + GM_getValue("bg_native") + ';"><div id="line1" class="line"></div><div  id="line2" class="line"></div></div></center>';
            txt += "<div id='sep' " + styleSep + "></br></div>"
            insertEventListeners = true;
        } else {
            flag = true
        }


        if (!document.getElementById("selectDivTactic")) {
            txt += "<div id='selectDivTactic' " + styleTable + ">Tactics: <select id='changeTactic'>"
            for (let [clave] of tacticsMap) {
                txt += "<option value='" + clave + "'>" + clave + "</option>"
            }
            txt += `</select> Initial date: <input id='initial_date_stx' type='date' value='${filter_initial_date}'> Final Date: <input id='final_date_stx' type='date' value='${filter_final_date}'>
 <button class="btn-save" style="width: 6.6em; height:1.5em; padding: 0 0; color:white; background-color:rgb(228, 200, 0); font-family: 'Roboto',serif; font-weight:bold; font-size:revert;"
 id="filterStx"><i class="bi bi-funnel-fill" style="font-style:normal;"> Filter</i></button>`
        }

        let tableDisplay = ""
        if (document.getElementById("selectDivTactic")) {

            let elem = document.getElementById("selectDivTactic");

            if (window.getComputedStyle(elem).display === "none") {
                tableDisplay = "display: none;"
            }
        }

        txt += `<table id=showMenu style="margin: 0 auto; text-align:center; min-width:200px; border-collapse: collapse; margin-top: 10px; ${tableDisplay};">
  <thead style="background-color:${GM_getValue("bg_native")}; color:${GM_getValue("color_native")};"><tr>
  <th style="padding:5px; margin: 0 auto; text-align:center;">M</th>
  <th style="padding:5px; margin: 0 auto; text-align:center;">W</th>
  <th style="padding:5px; margin: 0 auto; text-align:center;">D</th>
  <th style="padding:5px; margin: 0 auto; text-align:center;">L</th>
  <th style="padding:5px; margin: 0 auto; text-align:center;">+</th>
  <th style="padding:5px; margin: 0 auto; text-align:center;">-</th>
  <th style="padding:5px; margin: 0 auto; text-align:center;">=</th>
  </tr>
  </thead>
  <tbody>
    <tr>
      <td style="padding: 5px; text-align:center;">${tacticsMap.get(actual_tactic).pj}</td>
      <td style="padding: 5px; text-align:center;">${tacticsMap.get(actual_tactic).g}</td>
      <td style="padding: 5px; text-align:center;">${tacticsMap.get(actual_tactic).e}</td>
      <td style="padding: 5px; text-align:center;">${tacticsMap.get(actual_tactic).p}</td>
      <td style="padding: 5px; text-align:center;">${tacticsMap.get(actual_tactic).gf}</td>
      <td style="padding: 5px; text-align:center;">${tacticsMap.get(actual_tactic).gc}</td>
      <td style="padding: 5px; text-align:center;">${tacticsMap.get(actual_tactic).gf - tacticsMap.get(actual_tactic).gc}</td>
    </tr>
    </tbody>
  </table></div></center>
`
        if (flag) {
            document.getElementById("selectDivTactic").insertAdjacentHTML('afterend', txt);
        } else {
            //document.getElementById("moreInfo").insertAdjacentHTML('afterend',txt);
            tables.insertAdjacentHTML('afterend', txt);
        }

        document.getElementById("filterStx").addEventListener("click", function () {
            changeDates = false
            tactisResumeData()
            changeDates = true

        });



        document.getElementById("changeTactic").addEventListener("change", function (event) {
            let valorSeleccionado = event.target.value;
            if (document.getElementById("showMenu")) {
                document.getElementById("showMenu").remove()
            }
            tactisResultsResume(valorSeleccionado)
        });

        document.getElementById("initial_date_stx").addEventListener("change", function () {
            filter_initial_date = document.getElementById("initial_date_stx").value
        });

        document.getElementById("final_date_stx").addEventListener("change", function () {
            filter_final_date = document.getElementById("final_date_stx").value
        });

        if (insertEventListeners) {
            if (GM_getValue("show_tactic_filter") === true) {
                document.getElementById("line2").style.transform = 'rotateZ(0deg)';
                document.getElementById("line1").style.transform = 'rotateZ(180deg)';
                document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
            }


            document.getElementById("moreInfo").addEventListener('click', function () {
                document.getElementById("moreInfo").classList.toggle('active');

                if (document.getElementById("moreInfo").classList.contains("active")) {
                    document.getElementById("line2").style.transform = 'rotateZ(0deg)';
                    document.getElementById("line1").style.transform = 'rotateZ(180deg)';
                    document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
                    $('#sep').fadeIn(1);
                    $('#selectDivTactic').fadeIn('slow');
                    $('#showMenu').fadeIn('slow');
                } else {
                    document.getElementById("line2").style.transform = 'rotateZ(45deg)';
                    document.getElementById("line1").style.transform = 'rotateZ(-45deg)';
                    document.getElementById("moreInfo").style.transform = 'rotateZ(45deg)';
                    $('#sep').fadeOut('slow');
                    $('#selectDivTactic').fadeOut('slow');
                    $('#showMenu').fadeOut('slow');
                }

            });

        }



    }
    //Alternative players
    function insertAvgRowAltTable() {
        let positionsColors=GM_getValue("positionsColors")
        let urlParams1 = new URLSearchParams(window.location.search);
        let nationalTeam=false
        if ((urlParams1.has('p')) && (urlParams1.get('p') === 'national_teams')) {
            positionsColors=false
            nationalTeam=true;
        }
        if ((positionsColors) && (!document.getElementById("positionsFilter"))) {



            let contenidoNuevo = "<div id='positionsFilter'>";

            contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="posAll" value="All">All</label>`;

            if (window.sport === "soccer") {
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos0" value="Goalkeeper">Goalkeeper</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos1" value="Defender">Defender</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos2" value="Midfielder">Midfielder</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos3" value="Striker">Striker</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos4" value="Wing">Wing</label>`;
            } else {
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos0" value="Goalkeeper_hockey">Goalkeeper</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos1" value="Defender_hockey">Defender</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos2" value="Center">Center</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos4" value="Wing_hockey">Wing</label>`;
            }

            contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="posNone" value="None">Unasigned</label>`;
            contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="on_tm" value="None">On Sale</label>`;
            contenidoNuevo += "</div>";


            document.getElementById('squad-search-toggle')
                .insertAdjacentHTML('beforebegin', contenidoNuevo);

        }
        let iColor = "white";
        let excluded = [13,14]
        let fieldIndexes = [1,2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

        if (window.sport === "hockey") {
            excluded = [1]
            fieldIndexes = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        }
        let table = document.querySelector(".hitlist.alt-view-table-mobile")
        let isMobile = true;
        let nameIndex = 0;
        if (window.stx_device === "computer") {
            iColor = "#555";
            nameIndex = 1;
            if (window.sport === "soccer") {
                excluded = [17, 18]
                fieldIndexes = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
                if(nationalTeam){
                    excluded = [14, 15]
                    fieldIndexes = [2,3,4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
                }
            } else {
                fieldIndexes = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
                excluded = [6]
                if(nationalTeam){
                    excluded = []
                    fieldIndexes = [3,4,5, 6, 7, 8, 9, 10, 11, 12, 13];
                }
            }

            table = document.getElementById('playerAltViewTable');
            isMobile = false;
        }
        if (!table) { return; }

        if (positionsColors) {


            /* document.addEventListener('change', (e) => {
                 if (!e.target.classList.contains('statsxente')) return;
                 if (e.target.id === "posAll") {
                     document.querySelectorAll('.statsxente:not(#posAll)').forEach(cb => cb.checked = false);
                 } else {
                     document.getElementById("posAll").checked = false;
                 }
                 const selected = [...document.querySelectorAll('.statsxente:checked')].map(el => el.value);
                 const isAll = e.target.id === "posAll";
                 const noneChecked = document.getElementById("posNone").checked;
                 document.querySelectorAll('#squad_summary tr:not(#stx-avg-row)').forEach(tr => {
                     const pos = tr.cells[nameIndex]?.dataset.pos;
                     const show = isAll
                         || selected.includes(pos)
                         || (noneChecked && (pos === "None" || pos === undefined || pos === "undefined"));
                     tr.style.display = show ? "table-row" : "none";
                 });
             });*/

            document.addEventListener('change', (e) => {
                if (!e.target.classList.contains('statsxente')) return;
                if (e.target.id === "posAll") {
                    document.querySelectorAll('.statsxente:not(#posAll)').forEach(cb => cb.checked = false);
                } else {
                    document.getElementById("posAll").checked = false;
                }
                const selected = [...document.querySelectorAll('.statsxente:checked')].map(el => el.value);
                const isAll = e.target.id === "posAll";
                const noneChecked = document.getElementById("posNone").checked;
                const onTmChecked = document.getElementById("on_tm")?.checked; // nuevo
                document.querySelectorAll('#squad_summary tr:not(#stx-avg-row)').forEach(tr => {
                    const pos = tr.cells[nameIndex]?.dataset.pos;
                    const showByPos = isAll
                        || selected.includes(pos)
                        || (noneChecked && (pos === "None" || pos === undefined || pos === "undefined"));
                    const show = onTmChecked                      // nuevo
                        ? tr.cells[nameIndex]?.dataset.market === "on_tm"
                        : showByPos;
                    tr.style.display = show ? "table-row" : "none";
                });
            });


        }







        const ths = table.querySelectorAll('thead tr th');
        const lastTh = ths[fieldIndexes[fieldIndexes.length - 1] + 1];
        const hasCheckbox = lastTh?.querySelector('input[type="checkbox"]') !== null;


        ///Positions colors
        if (positionsColors) {
            table.querySelectorAll('tbody tr').forEach(row => {
                const cells = row.querySelectorAll('td');
                const a = cells[nameIndex].querySelector('a');
                const href = a.getAttribute('href');
                const params = new URLSearchParams(href.split('?')[1]);
                const pid = params.get('pid');
                let pos = playerPositions.get(pid);
                if(pos==="None"){
                    cells[nameIndex].style.setProperty("background-color","#dddddd", "important");
                }else{
                    cells[nameIndex].style.setProperty("background-color", playerPosColors.get(pos), "important");
                }
                cells[nameIndex].style.borderRadius = "3px";
                cells[nameIndex].dataset.pos = pos;

                if(ownTMPlayers.has(pid)){
                    cells[nameIndex].dataset.market = "on_tm";
                    cells[nameIndex].innerHTML="💰"+cells[nameIndex].innerHTML
                    cells[nameIndex].style.whiteSpace = "nowrap";
                    cells[nameIndex].querySelector('a')?.style.setProperty('display', 'inline', 'important');
                }


                //partialsSkills.set(playerId,partials)

            });
        }


        if (!hasCheckbox) { //Mazyar compatibility
            fieldIndexes.push(fieldIndexes[fieldIndexes.length - 1] + 1)
        } else {

            const headerRow = table.querySelector('thead tr');
            const th = document.createElement('th');
            th.align = 'right';
            th.className = 'header';
            if (window.stx_device === "computer") {
                th.innerHTML = '<a id="header_sorter_t" href="#" title="SUM Skills">T</a>';
            } else {
                th.innerHTML = '<i class="bi bi-caret-up-fill" style="display:none;"></i><span title="SUM Skills" style="font-size: 11px;">T</span>';
            }



            th.addEventListener('click', () => {
                if (document.getElementById("header_sorter_t")) {
                    document.getElementById("header_sorter_t").remove()
                    th.innerHTML = '<i class="bi bi-caret-up-fill" style="display:none;"></i><span title="SUM Skills" style="font-size: 11px;">T</span>';
                }
                const tbody = table.querySelector('tbody');
                const rows = Array.from(tbody.querySelectorAll('tr'));
                const colIndex = th.cellIndex;
                const asc = th.dataset.order !== 'asc';
                const icon = th.querySelector("i");
                icon.style.color = iColor;
                icon.classList.value = '';
                icon.style.display = "inline";
                if (asc) {
                    icon.classList.add("bi", "bi-caret-down-fill");
                } else {
                    icon.classList.add("bi", "bi-caret-up-fill");
                }
                th.dataset.order = asc ? 'asc' : 'desc';

                rows.sort((a, b) => {
                    let aVal = parseInt(a.cells[colIndex]?.textContent.trim()) || 0;
                    let bVal = parseInt(b.cells[colIndex]?.textContent.trim()) || 0;
                    return asc ? bVal - aVal : aVal - bVal;
                });

                rows.forEach(row => tbody.appendChild(row));
            });

            const thAtIndex10 = headerRow.children[fieldIndexes[fieldIndexes.length - 1]];
            thAtIndex10.insertAdjacentElement('afterend', th);

            let startIndex = 2;
            if(nationalTeam){
                startIndex=1
            }
            if (isMobile) {
                startIndex = 1;
            }

            table.querySelectorAll('tbody tr').forEach(row => {
                const cells = row.querySelectorAll('td');
                const a = cells[nameIndex].querySelector('a');
                const href = a.getAttribute('href');
                const params = new URLSearchParams(href.split('?')[1]);
                const pid = params.get('pid');
                const sum = fieldIndexes
                    .slice(startIndex)
                    .reduce((acc, idx) => {
                        if (excluded.includes(idx)) return acc;

                        return acc + (parseInt(cells[idx]?.textContent?.trim()) || 0);
                    }, 0);

                const td = document.createElement('td');
                td.textContent = sum;
                td.align = 'right';
                td.style.fontWeight = '600';
                td.style.color = "black"
                let tdAtIndex10 = cells[fieldIndexes[fieldIndexes.length - 1]];
                tdAtIndex10.insertAdjacentElement('afterend', td);
            })

            fieldIndexes.push(fieldIndexes[fieldIndexes.length - 1] + 1)
        }

        if (!table) return;
        const scrollContainer = table.closest('.responsive-show');
        if (scrollContainer) {
            const computed = getComputedStyle(scrollContainer);
            if (computed.overflow === 'hidden' || computed.overflowY === 'hidden') {
                scrollContainer.style.overflowY = 'visible';
            }
        }

        const avgRow = document.createElement('tr');
        avgRow.id = 'stx-avg-row';
        if (isMobile) {
            Object.assign(avgRow.style, {
                background: '#9b9b9b',
                display: 'none',
                zIndex: '10'
            });
        } else {

            Object.assign(avgRow.style, {
                position: 'sticky',
                top: '0',
                background: '#9b9b9b',
                display: 'none',
                zIndex: '40'
            });

        }

        const totalCols = table.querySelector('thead tr').children.length;
        for (let i = 0; i < totalCols; i++) {
            const td = document.createElement('td');
            td.style.padding = '4px 2px';
            td.style.fontFamily = "'DM Sans', sans-serif";
            td.style.fontSize = '12px';
            td.style.fontWeight = '600';
            td.style.color = 'white';
            td.style.backgroundColor = '#555555';

            if (isMobile) {
                td.style.position = 'sticky';
                td.style.top = '4.25em';
                td.style.zIndex = '500';
            }

            if (i === 0) {
                td.textContent = 'AVG';
                td.id = 'stx-avg-name'
                td.style.whiteSpace = 'nowrap';
            } else if (i === 1) {
                if (!isMobile) {
                    td.id = 'stx-avg-count';
                    td.style.color = 'white';
                    td.style.fontSize = '12px';
                } else {
                    td.id = `stx-avg-field-${i}`;
                    td.align = 'right';
                }

            } else if (fieldIndexes.includes(i)) {
                td.id = `stx-avg-field-${i}`;
                td.align = 'right';
            }
            avgRow.appendChild(td);
        }

        table.querySelector('thead').appendChild(avgRow);
        table.style.borderCollapse = 'collapse';


        let txt='</br><center><div id="buttonsPartials"><button class="btn-save" style="width: 7.6em; height:1.75em; padding: 0 0; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="showPartials"><i class="bi bi-circle-half" style="font-style:normal;"> Partials</i></button>'
        txt+='  <button class="btn-save" style="width: 7.6em; height:1.75em; padding: 0 0; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="getPartials"><i class="bi bi-arrow-repeat" style="font-style:normal;"> Refresh Data</i></button></div></center>'

        document.getElementById("positionsFilter").insertAdjacentHTML('afterend',txt);


        document.getElementById('getPartials').addEventListener('click', function (e) {
            let clase = "loader-" + window.sport
            document.getElementById("buttonsPartials").insertAdjacentHTML("afterend", "<div id='hp_loader'></br></br></br><div style='width:50%; margin: 0 auto; text-align: center;'><b>Loading...</b><div id='loader' class='" + clase + "' style='height:25px'></div></div></div>");
            playerPartialSkillsAlternative()

        });

        document.getElementById('showPartials').addEventListener('click', function (e) {
            table.querySelectorAll('tbody tr').forEach(row => {
                const cells = row.querySelectorAll('td');
                const a = cells[nameIndex].querySelector('a');
                const href = a.getAttribute('href');
                const params = new URLSearchParams(href.split('?')[1]);
                const pid = params.get('pid');
                let init=6
                let fin=4
                let skillsCount=0;
                if(window.sport=="soccer"){
                    init=6
                    fin=4
                    let skillsCount=0;
                    if (window.stx_device === "mobile") {
                        init=3
                        fin=4
                    }

                }else{

                    init=7
                    fin=2
                    skillsCount=0;
                    if (window.stx_device === "mobile") {

                        init=3
                        fin=2
                    }

                }

                let skills=partialsSkills.get(pid)
                let total=0;
                for (let i = init; i < cells.length-fin; i++) {
                    const actual = parseFloat(cells[i].textContent.trim());
                    const resultado = actual + parseFloat(skills[skillsCount]);
                    cells[i].textContent = Math.round(resultado * 100) / 100;
                    total+=skills[skillsCount]
                    skillsCount++;
                }
                const actual = parseFloat(cells[cells.length-2].textContent.trim());
                const resultado = actual + total;
                cells[cells.length-2].textContent=Math.round(resultado * 100) / 100;
            });

        });


        //if ((urlParams1.has('p')) && (urlParams1.get('p') !== 'national_teams')) {
        altTableEventListeners(table, fieldIndexes, isMobile)
        // }

    }
    function updateAltTable(table, fieldIndexes, isMobile) {
        let avgRow = document.getElementById('stx-avg-row')
        let checked = table.querySelectorAll('.snapshot__check-player:checked');
        if (checked.length === 0) {
            avgRow.style.display = 'none';
            return;
        }
        const totals = {};
        fieldIndexes.forEach(idx => totals[idx] = 0);
        checked.forEach(chk => {
            const row = chk.closest('tr');
            const cells = row.querySelectorAll('td');
            fieldIndexes.forEach(idx => {
                totals[idx] += parseInt(cells[idx]?.textContent?.trim()) || 0;
            });
        });

        avgRow.style.display = '';
        if (isMobile) {
            document.getElementById('stx-avg-name').textContent = `AVG (${checked.length} players)`;
        } else {
            document.getElementById('stx-avg-count').textContent = `${checked.length} players`;
        }
        fieldIndexes.forEach(idx => {
            const cell = document.getElementById(`stx-avg-field-${idx}`);
            if (cell) {
                let avg = totals[idx] / checked.length;
                cell.textContent = avg % 1 === 0 ? avg : Math.round(avg * 100) / 100;
                cell.style.color = "white"
            }
        });
    }
    //Match Predictor
    function matchPredictor() {
        getDeviceFormat()
        let elementos = document.querySelectorAll('.match-predictor-wrapper');
        if (elementos.length > 0) {
            let tables = elementos[0].querySelectorAll('.hitlist.match-list');
            if (tables.length > 0) {
                let filas = tables[0].querySelectorAll('table tr');
                let linkIds = ""
                let contIds = 0

                filas.forEach(fila => {
                    let primerTd = fila.querySelector('td');
                    if (primerTd) {
                        let enlace = primerTd.querySelector('a');
                        if (enlace) {
                            let urlObj = new URL(enlace.href);
                            let params = new URLSearchParams(urlObj.search);
                            let midValue = params.get('mid');
                            linkIds += "&idPartido" + contIds + "=" + midValue
                            contIds++
                            let clase = "loader-" + window.sport
                            primerTd.innerHTML += "</br><div id='hp_loader" + midValue + "'><div id='loader' class='" + clase + "' style='width:8em; height:1.5em;'></div>"


                        }
                    }
                });

                GM_xmlhttpRequest({
                    method: "GET",
                    url: "https://statsxente.com/MZ1/Functions/tamper_elo_predictor_nt.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + linkIds,
                    headers: {
                        "Content-Type": "application/json"
                    },
                    onerror: function () {
                        notifySnackBarError("Predictor Event");
                    },
                    onload: function (response) {
                        let jsonResponse = JSON.parse(response.responseText);
                        filas.forEach(fila => {
                            let primerTd = fila.querySelector('td');
                            if (primerTd) {
                                let enlace = primerTd.querySelector('a');
                                if (enlace) {
                                    let urlObj = new URL(enlace.href);
                                    let params = new URLSearchParams(urlObj.search);
                                    let midValue = params.get('mid');
                                    let elo_home = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[midValue]['elo_home']))
                                    let elo_away = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[midValue]['elo_away']))
                                    let lm_home
                                    let lm_away
                                    if (window.stx_device === "computer") {
                                        lm_home = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[midValue]['lm_home']))
                                        lm_away = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[midValue]['lm_away']))
                                    } else {
                                        lm_home = Math.round(jsonResponse[midValue]['lm_home'] / 1_000_000) + "M";
                                        lm_away = Math.round(jsonResponse[midValue]['lm_away'] / 1_000_000) + "M";
                                    }
                                    primerTd.innerHTML += "<b>ELO:</b> " + elo_home + " - " + elo_away + "</br><b>LMV:</b> " + lm_home + " - " + lm_away
                                    document.getElementById("hp_loader" + midValue).remove();

                                }
                            }
                        });


                    }
                });
            }
        }
    }
    //Shot ids and countries on cups lists
    function showCountriesAndTeamIds() {
        let elements = document.querySelectorAll('.ui-tabs-nav.ui-helper-reset.ui-helper-clearfix.ui-widget-header.ui-corner-all');
        let secondUl = elements[1];
        let newLi = document.createElement('li');
        newLi.innerHTML = '<button class="btn-save" style="margin-top: 3px; width: 6.6em; height:1.75em; padding: 0 0; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + ' ;font-family: Roboto; font-weight:bold; font-size:revert;" id="showData"><i class="bi bi-plus-circle" style="font-style:normal;"> Show More</i></button>';
        secondUl.appendChild(newLi);

        document.getElementById("showData").parentNode.addEventListener('click', function () {
            let aElement = document.querySelector('a[href="#joined_cups"]')
            let table_id = 1;
            let cols_default = 4
            if (aElement) {
                let parentLi = aElement.closest('li'); // Busca el li más cercano padre
                if (parentLi && parentLi.classList.contains('ui-tabs-active')) {
                    table_id = 0
                    cols_default = 5
                }
            }

            let tables = document.querySelectorAll('.hitlist.hitlist-compact-list-included');
            if (tables[table_id].rows[0].cells.length > cols_default) {

                let lastColIndex = tables[table_id].rows[0].cells.length - 1;
                for (let row of tables[table_id].rows) {
                    if (row.cells.length > lastColIndex) {
                        row.deleteCell(lastColIndex);
                    }
                }
                lastColIndex = tables[table_id].rows[0].cells.length - 1;
                for (let row of tables[table_id].rows) {
                    if (row.cells.length > lastColIndex) {
                        row.deleteCell(lastColIndex);
                    }
                }

            }

            let cont = 0;
            tables[table_id].querySelectorAll('tr').forEach(row => {
                let tds = row.querySelectorAll('td');
                let newCell = document.createElement('td'); // Crear una nueva celda
                if (cont === 0) {
                    newCell.textContent = 'Team ID';
                } else {
                    let team_data = extractTeamData(tds[3].getElementsByTagName("a"));
                    newCell.textContent = team_data[0];
                }
                row.appendChild(newCell);
                cont++
            });

            //Country
            cont = 0;
            tables[table_id].querySelectorAll('tr').forEach(row => {
                let tds = row.querySelectorAll('td');

                let newCell = document.createElement('td'); // Crear una nueva celda
                if (cont === 0) {
                    newCell.textContent = 'Country';
                } else {
                    let team_data = extractTeamData(tds[3].getElementsByTagName("a"));
                    let team_id_search = team_data[0]
                    let imgs = tds[3].querySelectorAll('img')

                    let clase = "loader-" + window.sport
                    newCell.innerHTML = "<div id='hp_loader'></br><div style='width:50%; margin: 0 auto; text-align: center;'><div id='loader' class='" + clase + "' style='height:15px'></div></div></div>";

                    fetch("https://www.managerzone.com/xml/manager_data.php?sport_id=" + window.sport_id + "&team_id=" + team_id_search, {
                        method: "GET",
                        credentials: "include"
                    })
                        .then(response => response.text())
                        .then(text => {
                            let parser = new DOMParser();
                            let xmlDoc = parser.parseFromString(text, "text/xml");
                            let userData = xmlDoc.getElementsByTagName("UserData");
                            return userData[0].getAttribute("countryShortname");
                        })
                        .then(teamCountry => {
                            if (imgs.length === 0) {
                                let flag = '<img title="España" src="img/flags/12/' + teamCountry.toLowerCase() + '.png" width="12" height="12" style="border: none" alt="">'
                                let spans = tds[3].querySelectorAll('span')
                                spans[0].innerHTML = flag + " " + spans[0].innerHTML
                            }
                            newCell.textContent = teamCountry.toLowerCase(); // Aquí insertas el valor recibido
                        })
                        .catch(() => {
                            notifySnackBarError("Manager Data");
                            newCell.textContent = 'Error';
                        });
                }




                row.appendChild(newCell);
                cont++
            });






        });

    }
    //Stats Page
    function statsPage() {
        let elemento = document.getElementById('showGrafStats');
        if (elemento) {
            elemento.remove();
        }

        let team_id = ""
        let urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('tid')) {
            team_id = urlParams.get("tid")
        } else {

            if (window.sport === "soccer") {
                if ((GM_getValue("soccer_team_id") === undefined) || (GM_getValue("soccer_team_id") === "")) {
                    let div = document.getElementById("infoAboutTeam")
                    let dds = div.getElementsByTagName("dd")
                    let spans = dds[0].getElementsByTagName("span")
                    let raw_id = spans[2].innerText
                    let id = raw_id.replace(')', '')
                    id = id.replace('(', '')
                    GM_setValue("soccer_team_id", id)
                }
                team_id = GM_getValue("soccer_team_id")
            } else {
                if ((GM_getValue("hockey_team_id") === undefined) || (GM_getValue("hockey_team_id") === "")) {
                    let div = document.getElementById("infoAboutTeam")
                    let dds = div.getElementsByTagName("dd")
                    let spans = dds[0].getElementsByTagName("span")
                    let raw_id = spans[2].innerText
                    let id = raw_id.replace(')', '')
                    id = id.replace('(', '')
                    GM_setValue("hockey_team_id", id)
                }
                team_id = GM_getValue("hockey_team_id")
            }

        }

        if (!document.getElementById('eloReviewTable')) {
            let clase = "loader-" + window.sport
            let divLoader =
                "</br>" +
                "<div id='hp_loader' style='text-align:center; margin: 0 auto; width:50%;'>" +
                "<div style='text-align:center;'><b>Loading...</b></div>" +
                "<div id='loader' class='" + clase + "' style='height:25px'></div>" +
                "</div>";
            document.getElementById("statsTabs-1").insertAdjacentHTML("beforebegin", divLoader);
            GM_xmlhttpRequest({
                method: "GET",
                url: "https://statsxente.com/MZ1/Functions/tamper_elo_review.php?stx_u="+GM_getValue("stx_u","")+"&sport=" + window.sport + "&team_id=" + team_id,
                headers: {
                    "Content-Type": "application/json"
                },
                onerror: function () {
                    notifySnackBarError("ELO Review");
                },
                onload: function (response) {
                    let jsonResponse = JSON.parse(response.responseText);
                    let thStyle = "style='background-color: " + GM_getValue("bg_native") + "; color: " + GM_getValue("color_native") + ";'"
                    let thStyleLeft = "style='background-color: " + GM_getValue("bg_native") + "; color: " + GM_getValue("color_native") + "; text-align:left;'"
                    let table = '<br><h3>ELO Review</h3>'
                    let style = 'max-width: 100%; overflow-x: auto; display: block; width:100%;'
                    getDeviceFormat()
                    if (window.stx_device === "computer") {
                        style = "width:85%; margin: 0 auto;"
                    }
                    table += '<div style="display: block;justify-content: center;align-items: center;max-height: 100%; text-align: center;">'

                    table += '<table id="eloReviewTable" class="matchValuesTable" style="' + style + ' background-color: transparent;'
                    table += ' border: 0px; color: ' + GM_getValue("color_native") + ';"><thead><tr>'
                    table += '<th id=thTransparent0 style="background-color:transparent; border:0;"></th>'
                    table += "<th style='border-top-left-radius: 5px; background-color: " + GM_getValue("bg_native") + "; color: " + GM_getValue("color_native") + ";'>Min</th><th " + thStyle + ">Avg</th><th  " + thStyle + ">Max</th>"
                    table += "<th  style='background-color: " + GM_getValue("bg_native") + "; color: " + GM_getValue("color_native") + "; text-align:left;'>ELO</th>"
                    table += "<th  style='background-color: " + GM_getValue("bg_native") + "; color: " + GM_getValue("color_native") + "; text-align:left;'>ELO Pos</th>"
                    table += "<th  " + thStyleLeft + ">Change Week</th><th  " + thStyleLeft + ">Change Month</th>"
                    table += "<th  " + thStyleLeft + ">Change 3 Months</th><th  " + thStyleLeft + ">Change 6 Months</th>"
                    table += "<th style='border-top-right-radius: 5px; background-color: " + GM_getValue("bg_native") + "; color: " + GM_getValue("color_native") + "; text-align:left;'>Change Year</th>"
                    // table+="<th style='background-color: "+GM_getValue("bg_native")+"; color: "+GM_getValue("color_native")+"; text-align:left;'>ELO</th>"
                    // table+="<th style='border-top-right-radius: 5px; background-color: "+GM_getValue("bg_native")+"; color: "+GM_getValue("color_native")+"; text-align:center;'>ELO Pos</th>"
                    table += "</tr></thead>"
                    table += "<tbody><tr>"

                    let lista = ["senior", "U23", "U21", "U18"];
                    for (let i = 0; i < lista.length; i++) {
                        let tmp_cat = lista[i]
                        let bottomStyle = ""
                        if (i === 0) {
                            table += "<th style='border-top-left-radius: 5px; background-color: " + GM_getValue("bg_native") + "; color: " + GM_getValue("color_native") + ";'>Senior</th>"
                        } else {
                            if (tmp_cat === "U18") {
                                table += "<th style='border-bottom-left-radius: 5px; background-color: " + GM_getValue("bg_native") + "; color: " + GM_getValue("color_native") + ";'>U18</th>"
                                bottomStyle = "border-bottom:1px solid " + GM_getValue("bg_native")
                            } else {
                                table += "<th  " + thStyle + ">" + tmp_cat + "</th>"
                            }

                        }
                        table += "<td style='" + bottomStyle + ";'>" + new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(jsonResponse[tmp_cat]['min']) + "</td>";
                        table += "<td style='" + bottomStyle + ";'>" + new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(jsonResponse[tmp_cat]['avg']) + "</td>";
                        table += "<td style='" + bottomStyle + ";'>" + new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(jsonResponse[tmp_cat]['max']) + "</td>";

                        table += "<td style='text-align: left; " + bottomStyle + "; font-weight: bold;'>"
                        table += new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(jsonResponse[tmp_cat]['actual_elo']) + "</td>";

                        table += "<td style='text-align: center; " + bottomStyle + ";'>"
                        table += new Intl.NumberFormat(window.userLocal).format(jsonResponse[tmp_cat]['ranking']) + "</td>";


                        let symbol = ""
                        let status = "down"
                        if (jsonResponse[tmp_cat]['week'] > 0) {
                            symbol = "&nbsp;"
                            status = "up"
                        }
                        if (jsonResponse[tmp_cat]['week'] === 0) {
                            symbol = "&nbsp;"
                            status = "cir_amarillo"
                        }

                        table += "<td style='text-align: left;" + bottomStyle + ";'>"
                        table += "<img alt='' src='https://statsxente.com/MZ1/View/Images/" + status + ".png' width='10px' height='10px'/>"
                        table += symbol
                        table += new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(jsonResponse[tmp_cat]['week']) + "</td>";


                        symbol = ""
                        status = "down"
                        if (jsonResponse[tmp_cat]['month'] > 0) {
                            symbol = "&nbsp;"
                            status = "up"
                        }
                        if (jsonResponse[tmp_cat]['month'] === 0) {
                            symbol = "&nbsp;"
                            status = "cir_amarillo"
                        }

                        table += "<td style='text-align: left;" + bottomStyle + ";'>"
                        table += "<img alt='' src='https://statsxente.com/MZ1/View/Images/" + status + ".png' width='10px' height='10px'/>"
                        table += symbol
                        table += new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(jsonResponse[tmp_cat]['month']) + "</td>";

                        symbol = ""
                        status = "down"
                        if (jsonResponse[tmp_cat]['3month'] > 0) {
                            symbol = "&nbsp;"
                            status = "up"
                        }
                        if (jsonResponse[tmp_cat]['3month'] === 0) {
                            symbol = "&nbsp;"
                            status = "cir_amarillo"
                        }

                        table += "<td style='text-align: left;" + bottomStyle + ";'>"
                        table += "<img alt='' src='https://statsxente.com/MZ1/View/Images/" + status + ".png' width='10px' height='10px'/>"
                        table += symbol
                        table += new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(jsonResponse[tmp_cat]['3month']) + "</td>";

                        symbol = ""
                        status = "down"
                        if (jsonResponse[tmp_cat]['6month'] > 0) {
                            symbol = "&nbsp;"
                            status = "up"
                        }
                        if (jsonResponse[tmp_cat]['6month'] === 0) {
                            symbol = "&nbsp;"
                            status = "cir_amarillo"
                        }

                        table += "<td style='text-align: left;" + bottomStyle + ";'>"
                        table += "<img alt='' src='https://statsxente.com/MZ1/View/Images/" + status + ".png' width='10px' height='10px'/>"
                        table += symbol
                        table += new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(jsonResponse[tmp_cat]['6month']) + "</td>";

                        symbol = ""
                        status = "down"
                        if (jsonResponse[tmp_cat]['year'] > 0) {
                            symbol = "&nbsp;"
                            status = "up"
                        }
                        if (jsonResponse[tmp_cat]['year'] === 0) {
                            symbol = "&nbsp;"
                            status = "cir_amarillo"
                        }

                        //table+="<td style='text-align: left; border-right:1px solid "+GM_getValue("bg_native")+";"+bottomStyle+";'>"
                        table += "<td style='text-align: left; " + bottomStyle + ";  border-right:1px solid " + GM_getValue("bg_native") + ";" + bottomStyle + ";'>"
                        table += "<img alt='' src='https://statsxente.com/MZ1/View/Images/" + status + ".png' width='10px' height='10px'/>"
                        table += symbol
                        table += new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(jsonResponse[tmp_cat]['year']) + "</td>";




                        table += "</tr><tr>"

                    }

                    table += "<tr><td colspan=9>"

                    table += '<button class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold;'
                    table += ' font-size:revert;" id="eloHistoryButton"><i class="bi bi-clock-history" style="font-style:normal;"> ELO History</i></button></td>'
                    table += "</tr></thead></table></center></div>"
                    document.getElementById("statsTabs-1").insertAdjacentHTML("beforebegin", table);
                    document.getElementById("hp_loader").remove()
                    document.getElementById("eloHistoryButton").addEventListener('click', function () {
                        let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=elo_history&team_id=" + team_id + "&sport=" + window.sport
                        openWindow(link, 0.95, 1.25);
                    });
                }

            });

        }
        let elements = document.querySelectorAll('.leagueStats');
        elements[elements.length - 1].insertAdjacentHTML("beforebegin", '<button class="btn-save" style="width: 8em; height:1.75em; padding: 0 0; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="showGrafStats"><i class="bi bi-bar-chart-fill" style="font-style:normal;"> Show Graph</i></button></br></br>');
        let listItems = elements[elements.length - 1].querySelectorAll('li')
        let as = listItems[0].querySelectorAll('a')
        let urlObj = new URL(as[0].href);
        let params = new URLSearchParams(urlObj.search);
        let type = params.get('type');
        let tid = params.get('tid');
        let link = "https://statsxente.com/MZ1/Graficos/graficoHistoricoDivisiones.php?idioma=" + window.lang + "&category=" + type + "&sport=" + window.sport + "&team_id=" + tid

        document.getElementById("showGrafStats").addEventListener("click", function () {
            openWindow(link, 0.95, 1.25);
        });



        elemento = document.getElementById('showGrafScorers');
        if (elemento) {
            elemento.remove();
        }

        elements = document.querySelectorAll('.topScorers');
        let topScorersHtml = '<button class="btn-save" style="width: 8em; height:1.75em; padding: 0 0; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="showGrafScorers">'
        topScorersHtml += '<i class="bi bi-bar-chart-fill" style="font-style:normal;"> Show Graph</i></button> '
        if (window.sport === "hockey") {
            topScorersHtml += 'Order By: <select id="sortScorers" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px;">'
            topScorersHtml += '<option value="goals">Goals</option><option value="assists">Assists</option><option value="points">Points</option></select></br></br>';
        }
        elements[elements.length - 1].insertAdjacentHTML("beforebegin", topScorersHtml)
        listItems = elements[elements.length - 1].querySelectorAll('li')
        as = listItems[0].querySelectorAll('a')
        urlObj = new URL(as[0].href);
        params = new URLSearchParams(urlObj.search);
        type = params.get('type');
        tid = params.get('tid');
        let link1 = ""
        document.getElementById("showGrafScorers").addEventListener("click", function () {
            if (window.sport === "soccer") {
                link1 = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=top_scorers&idioma=" + window.lang + "&category=" + type + "&sport=" + window.sport + "&team_id=" + tid + "&limit=15"
            } else {
                link1 = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=top_scorers_hockey&idioma=" + window.lang + "&category=" + type + "&sport=" + window.sport + "&team_id=" + tid + "&limit=15&sort=" + document.getElementById("sortScorers").value
            }
            openWindow(link1, 0.95, 1.25);
        });



        ///Bans

        elemento = document.getElementById('showGrafBans');
        if (elemento) {
            elemento.remove();
        }

        elements = document.querySelectorAll('.topBadBoys');
        let topBansHtml = '<button class="btn-save" style="width: 8em; height:1.75em; padding: 0 0; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="showGrafBans">'
        topBansHtml += '<i class="bi bi-bar-chart-fill" style="font-style:normal;"> Show Graph</i></button> '
        if (window.sport === "soccer") {
            topBansHtml += 'Order By: <select id="sortScorers" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px;">'
            topBansHtml += '<option value="points">Points</option><option value="yellow">Yellows</option><option value="red">Reds</option></select></br></br>';
        }
        elements[elements.length - 1].insertAdjacentHTML("beforebegin", topBansHtml)
        listItems = elements[elements.length - 1].querySelectorAll('li')
        as = listItems[0].querySelectorAll('a')
        urlObj = new URL(as[0].href);
        params = new URLSearchParams(urlObj.search);
        type = params.get('type');
        tid = params.get('tid');
        let link2 = ""
        document.getElementById("showGrafBans").addEventListener("click", function () {
            if (window.sport === "soccer") {
                link2 = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=top_bans&idioma=" + window.lang + "&category=" + type + "&sport=" + window.sport + "&team_id=" + tid + "&limit=15&sort=" + document.getElementById("sortScorers").value
            } else {
                link2 = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=top_bans_hockey&idioma=" + window.lang + "&category=" + type + "&sport=" + window.sport + "&team_id=" + tid + "&limit=15"
            }
            openWindow(link2, 0.95, 1.25);
        });


    }
    //ELO Rankings
    function eloRanks() {
        let original = document.getElementById("leftmenu_rank_national");
        //let original = document.getElementById("sub_page_nav_rank_national");

        const elo_aux_cats = new Map();
        elo_aux_cats.set("u18_elo", "ELO U18");
        elo_aux_cats.set("u21_elo", "ELO U21");
        elo_aux_cats.set("u23_elo", "ELO U23");
        elo_aux_cats.set("senior_elo", "ELO Senior");

        elo_aux_cats.forEach((valor, clave) => {
            let clon = original.cloneNode(true);
            clon.id = clave;
            original.parentNode.insertBefore(clon, original.nextSibling);
            let contenedor = document.getElementById(clave);
            let enlace = contenedor.querySelector("a");
            enlace.textContent = valor;
            enlace.innerHTML = '<img alt="" src="https://statsxente.com/MZ1/View/Images/main_icon.png" style="width: 15px; height: 15px; border: none; vertical-align: middle; padding: 0 4px 0 0; margin: 0;">' + enlace.innerHTML
            enlace.removeAttribute("href");
            enlace.addEventListener("click", function (event) {
                event.preventDefault();
                let link = "https://statsxente.com/MZ1/Functions/redirect.php?l=" + clave + "_" + window.sport + "&i=" + window.lang + "&d=" + GM_getValue("currency")
                openWindow(link, 0.95, 1.25);
            });
        });
    }
    //Training Report
    function trainingReport() {
        if (!document.getElementById("trainingDaysId")) {
            let elem = document.getElementsByClassName("headerPanel")
            elem[0].id = "trainingDaysId"
            document.getElementById("trainingDaysId").addEventListener('click', function () {
                setTimeout(function () {
                    if (document.getElementById("hp_loader")) { return }
                    waitToDOM(trainingReport, ".clippable.player_link", 0, 7000)
                    //waitToDOMById(trainingReport,"training_report",5000)
                }, 500);

            });
        }
        let key = "ball"
        if (window.sport === "hockey") {
            key = "puck"
        }

        let promesas = [];
        let clase = "loader-" + window.sport
        if (window.stx_device === "computer") {
            let elements0 = Array.from(document.querySelectorAll('td.dailyReportRightColumn'))
                .filter(td => td.innerHTML.includes('bar_pos'));
            elements0.forEach(element0 => {
                //let previousTd = element0.previousElementSibling.previousElementSibling.previousElementSibling;
                let previousTd = getPreviousElement(element0, ".skillColumn")

                if ((!previousTd.innerHTML.includes("training_graph_icon")) && (previousTd.innerHTML.includes("<img"))) {
                    let loaders = previousTd.getElementsByClassName("containerLoaderDiv")
                    if (loaders.length > 0) {
                        loaders[0].innerHTML = '<div id="hp_loader" class="' + clase + '" style="gap: 10px;display:inline-block; width:25%"></div>' + loaders[0].innerHTML;
                    } else {
                        previousTd.innerHTML = '<div id="hp_loader" class="' + clase + '" style="gap: 10px;display:inline-block; width:25%"></div>' + previousTd.innerHTML
                        previousTd.innerHTML = "<div class=containerLoaderDiv style='display: flex; align-items: center;gap: 8px;'>" + previousTd.innerHTML + "</div>"
                    }
                }
                if (element0.innerHTML.includes(key)) {
                    //let skills = element0.previousElementSibling.previousElementSibling;
                    let skills = getPreviousElementByTag(element0, "img", "skillBallSeparator")
                    let number_skills = skills.getElementsByClassName("skillBallSeparator")

                    if (number_skills.length > 3) {
                        let player_td = getPreviousElement(element0, ".playerColumn")
                        //let player_td = element0.previousElementSibling.previousElementSibling.previousElementSibling.previousElementSibling.previousElementSibling;
                        let player_as = player_td.getElementsByTagName("a")
                        let link = player_as[0].href
                        promesas.push(fetchAndProcessPlayerData(link, previousTd.innerText, previousTd, window.stx_device))
                    }
                }

            });

        } else {

            let elements0 = document.querySelectorAll('.playerColumn.hitlist-compact-list-column');
            elements0.forEach(element0 => {
                let dl = element0.getElementsByClassName("hitlist-compact-list markers")
                let newDL = document.createElement("dl");
                newDL.className = "hitlist-compact-list markers";
                newDL.innerHTML = '<div id="hp_loader" class="' + clase + '" style="display:inline-block; width:15%"></div>'
                dl[0].appendChild(newDL)
                if (element0.innerHTML.includes(key)) {
                    let number_skills = element0.getElementsByClassName("skillBallSeparator")
                    if (number_skills.length > 3) {
                        let player_as = element0.getElementsByTagName("a")
                        let link = player_as[0].href
                        let toChange = element0.getElementsByClassName("responsive-show floatRight")
                        promesas.push(fetchAndProcessPlayerData(link, toChange[0].innerText, toChange[0], window.stx_device))
                    }
                }
            });





        }

        const borrarElementos = () => {
            document.querySelectorAll('.' + clase).forEach(elemento => {
                if (!elemento.id.includes('tr_')) {
                    elemento.remove();
                }
            });
        };

        Promise.all(promesas)
            .then(borrarElementos)
            .catch(borrarElementos);



    }
    //Show ELO diff on clash matches
    function clashEloMatches() {
        let div = document.getElementById("latest-challenges")
        let tables = div.getElementsByTagName("table")
        if (tables.length > 0) {
            let table = tables[0]


            let rows = table.querySelectorAll("tr");

            let linkIds = ""
            let contIds = 0

            rows.forEach(row => {
                let tds = row.querySelectorAll("td");
                let secondTd = tds[1];
                let as = secondTd.getElementsByTagName("a")
                let urlObj = new URL("https://www.managerzone.com/" + as[0].getAttribute('href'));
                let params = new URLSearchParams(urlObj.search);
                let mid = params.get('mid');
                linkIds += "&idPartido" + contIds + "=" + mid
                contIds++
            });


            GM_xmlhttpRequest({
                method: "GET",
                url: "https://statsxente.com/MZ1/Functions/tamper_clash_matches_elo.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + linkIds,
                headers: {
                    "Content-Type": "application/json"
                },
                onerror: function () { notifySnackBarError("Clash ELO Matches") },
                onload: function (response) {

                    let jsonResponse = JSON.parse(response.responseText);
                    rows.forEach(row => {
                        let tds = row.querySelectorAll("td");
                        let secondTd = tds[1];
                        let as = secondTd.getElementsByTagName("a")
                        let urlObj = new URL("https://www.managerzone.com/" + as[0].getAttribute('href'));
                        let params = new URLSearchParams(urlObj.search);
                        let mid = params.get('mid');
                        let lastTd = row.querySelector("td:last-child");
                        if (lastTd) {
                            const clonedTd = lastTd.cloneNode(true);
                            let diff = jsonResponse[mid]
                            if (diff === undefined) {
                                clonedTd.innerHTML = `
  <div style="display: flex; align-items: center;">
  </div>
`;
                            } else {
                                diff = diff.toFixed(2)
                                clonedTd.innerHTML = `
  <div style="display: flex; align-items: center;">
    <img width='10px' height='10px' src='https://statsxente.com/MZ1/View/Images/diff_elo.png' alt=""/>
    <b style="margin-left: 5px;">${diff}</b>
  </div>
`;
                            }
                            clonedTd.style.width = "4em"
                            clonedTd.style.textAlign = "left"
                            row.appendChild(clonedTd);
                        }
                        lastTd.style.width = "3em"
                    });
                }

            });
        }
    }
    //Users ranking page
    function usersRank() {
        let initialValues = {};
        initialValues["senior"] = GM_getValue("league_default_senior");

        let linkIds = ""
        let tabla = document.getElementById("userRankTable");


        let values = new Map();
        values.set('valor23', 'U23 Value');
        values.set('valor21', 'U21 Value');
        values.set('valor18', 'U18 Value');
        values.set('salario', 'Salary');
        values.set('valorUPSenior', 'LM Value');
        values.set('valorUPSUB23', 'U23 LM Value');
        values.set('valorUPSUB21', 'U21 LM Value');
        values.set('valorUPSUB18', 'U18 LM Value');
        values.set('edad', 'Age');
        if (window.sport === "soccer") {
            values.set('valor11', 'TOP 11');
            values.set('valor11_23', 'U23 TOP 11');
            values.set('valor11_21', 'U21 TOP 11');
            values.set('valor11_18', 'U18 TOP 11');
        } else {
            values.set('valor11', 'TOP 21');
            values.set('valor11_23', 'U23 TOP 21');
            values.set('valor11_21', 'U21 TOP 21');
            values.set('valor11_18', 'U18 TOP 21');
        }
        values.set('noNac', 'Foreigners');
        values.set('elo', 'ELO Score');
        values.set('elo23', 'U23 ELO Score');
        values.set('elo21', 'U21 ELO Score');
        values.set('elo18', 'U18 ELO Score');
        values.set('numJugadores', 'Number of players');
        values.set('leagues_all', 'Leagues');
        values.set('world_leagues_all', 'World Leagues');
        values.set('youth_leagues_all', 'Youth Leagues');
        values.set('world_youth_leagues_all', 'Youth World Leagues');
        values.set('federation_leagues', 'Federation Leagues');
        values.set('cup', 'Cups');
        values.set('cup_u23', 'U23 Cups');
        values.set('cup_u21', 'U21 Cups');
        values.set('cup_u18', 'U18 Cups');
        values.set('special_cup', 'Special Cups');

        let contenidoNuevo = '<div id=testClick style="margin: 0 auto;">';
        getNativeTableStyles();

        ///MENU TABLE
        contenidoNuevo += "<table id=showMenu style='margin: 0 auto;'><thead style='border-color:white; margin: 0 auto; background-color:" + GM_getValue("bg_native") + "; color:" + GM_getValue("color_native") + ";'>"
        contenidoNuevo += "<tr>";
        contenidoNuevo += '<th style="text-align:center; margin: 0 auto; padding:4px;" colspan="4">Values</th>'
        contenidoNuevo += "</tr>";

        let styleTable = " style='margin: 0 auto; display:none;'";
        let styleIcon = ""
        let styleSep = "style='padding-top:5px;'";

        if (GM_getValue("show_league_selects") === true) {
            styleTable = " style='margin: 0 auto;'";
            styleIcon = " active"
            styleSep = " style='display:none;'";
        }


        contenidoNuevo += "<tr><td></td><td colspan='2' style='padding-top:5px;'>";
        contenidoNuevo += '<div id="moreInfo" class="expandable-icon' + styleIcon + '" style="margin: 0 auto; cursor:pointer; background-color:' + GM_getValue("bg_native") + ';"><div id="line1" class="line"></div><div  id="line2" class="line"></div></div></center>';
        contenidoNuevo += "</td><td></td></tr>";
        contenidoNuevo += "<tr><td colspan='5' id='separatorTd'" + styleSep + "></td></tr>";
        contenidoNuevo += "</table></center>";
        contenidoNuevo += '<table id=show3' + styleTable + '><tr><td><label>';

        if ("valor" === initialValues["senior"]) {
            contenidoNuevo += '<input class="statsxente" type="checkbox" checked id="valor" value="Value">Value</label></td>';
        } else {
            contenidoNuevo += '<input class="statsxente" type="checkbox" id="valor" value="Value">Value</label></td>';
        }

        values.forEach(function (valor, clave) {

            if (clave === "valorUPSenior") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "valor11") {
                contenidoNuevo += "</tr><tr>";
            }
            if (clave === "elo") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "leagues") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "leagues_all") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "cup") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === initialValues["senior"]) {
                contenidoNuevo += '<td><label><input class="statsxente" type="checkbox" checked value="' + valor + '" id="' + clave + '">' + valor + '</label></td>';
            } else {
                contenidoNuevo += '<td><label><input class="statsxente" type="checkbox" value="' + valor + '" id="' + clave + '">' + valor + '</label></td>';
            }
        });
        contenidoNuevo += "</tr></table></center>"
        contenidoNuevo += "</div></br>";
        values.set('valor', 'Value');

        tabla.insertAdjacentHTML('beforebegin', contenidoNuevo);

        if (GM_getValue("show_league_selects") === true) {
            document.getElementById("line2").style.transform = 'rotateZ(0deg)';
            document.getElementById("line1").style.transform = 'rotateZ(180deg)';
            document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
        }
        values.forEach(function (valor, clave) {
            let elemento = document.getElementById(clave);
            elemento.addEventListener('click', handleClickUserRank);
        });
        (function () {
            document.getElementById("moreInfo").addEventListener('click', function () {
                document.getElementById("moreInfo").classList.toggle('active');

                if (document.getElementById("moreInfo").classList.contains("active")) {
                    document.getElementById("line2").style.transform = 'rotateZ(0deg)';
                    document.getElementById("line1").style.transform = 'rotateZ(180deg)';
                    document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
                    $('#separatorTd').fadeOut(1);
                    document.getElementById("separatorTd").style.paddingTop = "5px";
                    $('#show3').fadeIn('slow');
                } else {
                    document.getElementById("line2").style.transform = 'rotateZ(45deg)';
                    document.getElementById("line1").style.transform = 'rotateZ(-45deg)';
                    document.getElementById("moreInfo").style.transform = 'rotateZ(45deg)';
                    $('#separatorTd').fadeIn(1);
                    $('#show3').fadeOut('slow');
                }

            });
        })();



        const filas = document.querySelectorAll("#userRankTable tr");
        let contIds = 0;
        for (let i = 1; i < filas.length; i++) {
            const fila = filas[i];
            const tercerTd = fila.children[4];
            const cuartoTd = fila.children[5];

            let data = extractTeamData(fila.children[3].getElementsByTagName("a"))
            linkIds += "&idEquipo" + contIds + "=" + data[0]
            contIds++;
            if (tercerTd && cuartoTd) {
                tercerTd.innerHTML = cuartoTd.innerHTML + " " + tercerTd.innerHTML;
                cuartoTd.innerHTML = ""
            }
        }

        let nuevaCeldaEncabezado = document.querySelector("#userRankTable th:last-of-type");
        nuevaCeldaEncabezado.innerHTML = "<a href='#'>" + values.get(initialValues["senior"]) + "</a>"
        nuevaCeldaEncabezado.style.textAlign = 'center';
        nuevaCeldaEncabezado.style.maxWidth = '8.5em';
        nuevaCeldaEncabezado.style.width = '8.5em';
        nuevaCeldaEncabezado.style.whiteSpace = 'nowrap';
        nuevaCeldaEncabezado.style.overflow = 'hidden';
        nuevaCeldaEncabezado.style.textOverflow = 'ellipsis';
        nuevaCeldaEncabezado.id = "stx_value"

        document.getElementById("stx_value").addEventListener("click", function () {
            setTimeout(function () {
                ordenarTabla(5, false, "userRankTable", false);
            }, 20);
        });





        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_teams.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + linkIds,
            headers: {
                "Content-Type": "application/json"
            },
            onerror: function () { notifySnackBarError("Teams") },
            onload: function (response) {
                teams_data = JSON.parse(response.responseText);
                const filas = document.querySelectorAll("#userRankTable tr");
                for (let i = 1; i < filas.length; i++) {
                    const fila = filas[i];
                    const tercerTd = fila.children[5];
                    let data = extractTeamData(fila.children[3].getElementsByTagName("a"))
                    tercerTd.innerText = new Intl.NumberFormat(window.userLocal).format(Math.round(teams_data[data[0]]['elo']))
                    tercerTd.align = "center";
                }
            }
        });
    }
    //Next matches page
    function nextMatches() {


        let selectElements = document.getElementsByName('limit');
        if (selectElements.length > 0) {
            let selectElement = selectElements[0];
            selectElement.addEventListener('change', function () {
                if (GM_getValue("eloNextMatchesFlag")) {
                    waitToDOM(nextMatches, ".group", 0, 7000)
                }
            });
        }
        selectElements = document.getElementsByName('selectType');
        if (selectElements.length > 0) {
            let selectElement = selectElements[0];
            selectElement.addEventListener('change', function () {
                if (GM_getValue("eloNextMatchesFlag")) {
                    waitToDOM(nextMatches, ".group", 0, 7000)
                }
            });
        }

        let played_div_menu = document.getElementById("matches_sub_nav")
        let div_show_scores = played_div_menu.getElementsByClassName("flex-grow-0")
        let showScoreSpan = div_show_scores[0].getElementsByTagName("span")

        showScoreSpan[1].addEventListener('click', function () {
            let urlParamsAux = new URLSearchParams(window.location.search);
            if ((!urlParamsAux.has('tid')) && (GM_getValue("tacticsResultsFlag"))) {
                waitToDOM(tactisResumeData, ".group", 0, 7000)
            }

            if (GM_getValue("eloPlayedMatchesFlag")) {
                waitToDOM(lastMatchesELO, ".group", 0, 7000)
            }

            if (GM_getValue("forfeitMatches")) {
                waitToDOM(lastMatchesForfeit, ".group", 0, 7000)
            }


        });

        let my_team_id = ""
        if (window.sport === "soccer") {
            if ((GM_getValue("soccer_team_id") === undefined) || (GM_getValue("soccer_team_id") === "")) {
                GM_setValue("soccer_team_id", document.getElementById("tid1").value)
            }
            my_team_id = GM_getValue("soccer_team_id")
        } else {
            if ((GM_getValue("hockey_team_id") === undefined) || (GM_getValue("hockey_team_id") === "")) {
                GM_setValue("hockey_team_id", document.getElementById("tid1").value)
            }
            my_team_id = GM_getValue("hockey_team_id")
        }


        let team_id = ""
        let flagMyTeam = true
        let urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('tid')) {
            team_id = urlParams.get("tid")
            flagMyTeam = false
        } else {
            team_id = my_team_id
        }


        let team_ids = []
        let linkIds = ""
        let contIds = 0
        let cIds = ""
        let contCIds = 0
        let comps = []
        let comp_ids = []
        let elements0 = document.querySelectorAll('.odd');

        elements0.forEach(element0 => {
            let cat = element0.getElementsByClassName("responsive-hide match-reference-text-wrapper flex-grow-0");
            if (cat.length > 0) {
                let links = cat[0].querySelectorAll('a');

                if (links.length > 0) {
                    let urlObj = new URL("https://www.managerzone.com" + links[0].getAttribute('href'));
                    let params = new URLSearchParams(urlObj.search);
                    let type = params.get('type');

                    if (type === null) {
                        let flagInsert = true
                        if ((params.get('p') === "cup") || (params.get('p') === "private_cup")) {


                            if (links[0].textContent.includes("U23")) {
                                flagInsert = false
                                comps[params.get('cid')] = "U23"
                            } else {
                                if (links[0].textContent.includes("U21")) {
                                    flagInsert = false
                                    comps[params.get('cid')] = "U21"
                                } else {


                                    if (links[0].textContent.includes("U18")) {
                                        flagInsert = false
                                        comps[params.get('cid')] = "U18"
                                    } else {
                                        flagInsert = true
                                        comps[params.get('cid')] = "SENIOR";
                                    }
                                }
                            }
                            if ((flagInsert) && (params.get('p') === "private_cup")) {
                                comp_ids.push(params.get('cid'));
                                cIds += "&idComp" + contCIds + "=" + params.get('cid')
                                contCIds++;
                            }
                        } else {

                            let id = 0;

                            switch (params.get('p')) {
                                case "cup":
                                    id = params.get('cid');
                                    break;
                                case "private_cup":
                                    id = params.get('cid');
                                    break;
                                case "friendly_series":
                                    id = params.get('fsid');
                                    break;
                                case "friendlyseries":
                                    id = params.get('fsid');
                                    break;

                            }

                            if (!comp_ids.includes(id)) {
                                comp_ids.push(id);
                                cIds += "&idComp" + contCIds + "=" + id
                                contCIds++;
                            }
                        }


                    }
                }
            }



            let elements1 = element0.querySelectorAll('.teams-wrapper .flex-grow-1');
            elements1.forEach(element1 => {
                let elements2 = element1.querySelectorAll('.clippable');
                elements2.forEach(element2 => {
                    let urlObj = new URL("https://www.managerzone.com/" + element2.getAttribute('href'));

                    let params = new URLSearchParams(urlObj.search);
                    let tidValue = params.get('tid');
                    if (tidValue !== null) {
                        if (!team_ids.includes(tidValue)) {
                            team_ids.push(tidValue);
                            linkIds += "&idEquipo" + contIds + "=" + tidValue
                            contIds++;
                        }
                    }
                });
            });
        });

        if (!team_ids.includes(team_id)) {
            linkIds += "&idEquipo" + contIds + "=" + team_id
            contIds++;
        }

        if (!team_ids.includes(my_team_id)) {
            linkIds += "&idEquipo" + contIds + "=" + my_team_id
        }
        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_elo_values.php?stx_u="+GM_getValue("stx_u","")+"&sport=" + window.sport + linkIds + cIds,
            headers: {
                "Content-Type": "application/json"
            },
            onerror: function () {
                notifySnackBarError("ELO Values");
            },
            onload: function (response) {
                let rawJSON = JSON.parse(response.responseText);
                let jsonResponse = rawJSON["teams"]


                for (let key in rawJSON["comps"]) {
                    comps[key] = rawJSON["comps"][key]['restriction']
                }

                let elements0 = document.querySelectorAll('.odd:not(.uxx)');
                elements0.forEach(element0 => {
                    let elements1 = element0.querySelectorAll('.teams-wrapper .flex-grow-1');
                    elements1.forEach(element1 => {
                        let elements2 = element1.querySelectorAll('.clippable');
                        elements2.forEach(element2 => {
                            let urlObj = new URL("https://www.managerzone.com/" + element2.getAttribute('href'));
                            let params = new URLSearchParams(urlObj.search);
                            let tidValue = params.get('tid');
                            if (tidValue !== null) {
                                tidValue = parseInt(tidValue)
                                let valor = 0;
                                if (jsonResponse[tidValue]?.SENIOR) {
                                    valor = new Intl.NumberFormat(window.userLocal).format(Number.parseFloat(jsonResponse[tidValue]["SENIOR"]).toFixed(0))
                                }
                                element1.innerHTML += "</br>" + valor;
                            } else {

                                if (!flagMyTeam) {
                                    tidValue = parseInt(my_team_id)
                                } else {
                                    tidValue = parseInt(team_id)
                                }
                                let valor = 0;
                                if (jsonResponse[tidValue]?.SENIOR) {
                                    valor = new Intl.NumberFormat(window.userLocal).format(Number.parseFloat(jsonResponse[tidValue]["SENIOR"]).toFixed(0))
                                }
                                element1.innerHTML += "</br>" + valor;
                            }
                        });
                    });
                });

                let temp_cats = []

                temp_cats["u23"] = "U23";
                temp_cats["u21"] = "U21";
                temp_cats["u18"] = "U18";
                temp_cats["u23_world"] = "U23";
                temp_cats["u21_world"] = "U21";
                temp_cats["u18_world"] = "U18";






                elements0 = document.querySelectorAll('.odd.uxx');

                elements0.forEach(element0 => {
                    let cat = element0.getElementsByClassName("responsive-hide match-reference-text-wrapper flex-grow-0");
                    let links = cat[0].querySelectorAll('a');
                    let type
                    let href = ""
                    if (links[0] !== undefined) {
                        href = links[0].getAttribute('href')
                    }

                    let urlObj = new URL("https://www.managerzone.com/" + href);
                    let params = new URLSearchParams(urlObj.search);
                    type = params.get('type');

                    let elo_type = "SENIOR"
                    if (type == null) {
                        if (params.get('cid') != null) {
                            elo_type = comps[params.get('cid')]
                        }
                        if (params.get('fsid') != null) {
                            elo_type = comps[params.get('fsid')]
                        }
                    } else {
                        elo_type = temp_cats[type]
                    }

                    let elements1 = element0.querySelectorAll('.teams-wrapper .flex-grow-1');
                    elements1.forEach(element1 => {
                        let elements2 = element1.querySelectorAll('.clippable');
                        elements2.forEach(element2 => {
                            let urlObj = new URL("https://www.managerzone.com/" + element2.getAttribute('href'));
                            let params = new URLSearchParams(urlObj.search);
                            let tidValue = params.get('tid');
                            if (tidValue !== null) {
                                tidValue = parseInt(tidValue)
                                let valor = 0;
                                if (jsonResponse[tidValue] && jsonResponse[tidValue][elo_type] !== undefined) {
                                    valor = new Intl.NumberFormat(window.userLocal).format(Number.parseFloat(jsonResponse[tidValue][elo_type]).toFixed(0))
                                }
                                element1.innerHTML += "</br>" + valor;
                            } else {
                                if (!flagMyTeam) {
                                    tidValue = parseInt(my_team_id)
                                } else {
                                    tidValue = parseInt(team_id)
                                }
                                let valor = 0;
                                if (jsonResponse[tidValue] && jsonResponse[tidValue][elo_type] !== undefined) {
                                    valor = new Intl.NumberFormat(window.userLocal).format(Number.parseFloat(jsonResponse[tidValue][elo_type]).toFixed(0))
                                }
                                element1.innerHTML += "</br>" + valor;
                            }
                        });
                    });
                });
            }
        });


    }
    //NT players page
    async function insertSkillsNTPlayer(){
        let contenedor = document.getElementById("players_container");
        if(!contenedor){
            contenedor = document.getElementById("thePlayers_0");
        }
        let enlace = contenedor?.querySelector(
            'a[href*="p=national_teams"][href*="sub=search"]'
        );
        if (enlace) {
            let url = new URL(enlace.href, window.location.origin);
            let pid = url.searchParams.get("pid");
            let ntid=GM_getValue("ntid","none")
            if(ntid!=="none"){
                let type="skills"
                let data=await getNTPlayerData(ntid,pid,type)
                let contenedor = document.querySelector(".skills-container.floatLeft.clearfix."+window.sport);
                let skills_names = document.querySelectorAll(".skill_name");
                if (contenedor && skills_names.length===0) {
                    contenedor.innerHTML += data.outerHTML;
                    let skill_vals= contenedor.querySelectorAll(".skillval");
                    skill_vals.forEach(skill => {
                        let skillValue = skill.querySelectorAll("span")
                        let valor = parseInt(skillValue[0].innerHTML, 10);
                        let dataToInsert = '<div class="skill" style="white-space: nowrap; font-size:0;padding: 0 0 0 4px;">'
                        for (let i = 0; i < valor; i++) {
                            if (skillValue[0].classList.contains('maxed')) {
                                dataToInsert += maxed_imgs.get('maxed_'+window.sport)
                            } else {
                                dataToInsert += maxed_imgs.get('unmaxed_'+window.sport)
                            }
                        }
                        let balls_td = skill.previousElementSibling;
                        balls_td.querySelector("#container").innerHTML=dataToInsert
                    });
                }
            }
        }
    }
    function getTacticsUseNationalTeam(){
        playersTacticsNT.clear();
        if(window.sport==="soccer"){
            teamTactic.tacticsData.TeamTactics.Tactic.forEach((tactic, key) => {
                tactic?.TacticPlayer?.forEach((player, key) => {
                    let y_=(0.328*parseFloat(player["@attributes"].y)) - 1.96
                    let position=player["@attributes"].pos
                    if(position==="on field"){
                        position = "Mf";
                        if (y_ < 112) position = "St";
                        if (y_ > 215) position = "De";
                        if (y_ > 300) position = "Gk";
                    }
                    switch(position){
                        case "subst mid":
                            position="Su, Mf"
                            break;
                        case "subst att":
                            position="Su, St"
                            break;
                        case "subst def":
                            position="Su, De"
                            break;
                        case "subst gk":
                            position="Su, Gk"
                            break;
                        case "subst ext":
                            position="Su"
                            break
                        case "gk":
                            position="Gk"
                            break;

                    }
                    let playerObj = {
                        id:player["@attributes"].playerId,
                        pos:position,
                        tactic:tactic["@attributes"].name,
                        y:y_,
                        yO:player["@attributes"].y
                    };
                    if (!playersTacticsNT.has(player["@attributes"].playerId)) {
                        playersTacticsNT.set(player["@attributes"].playerId, [playerObj]);
                    } else {
                        playersTacticsNT.get(player["@attributes"].playerId).push(playerObj);
                    }
                });
            });
        }else{
            let lines=["n1","n2","n3","n4"]
            teamTactic.tacticsData.TeamTactics.Tactic.forEach((tactic, key) => {
                tactic?.TacticLine?.forEach((line, key) => {
                    if(lines.includes(line["@attributes"].name)){
                        line.LinePlayer?.forEach((player, key) => {
                            let position=player["@attributes"].pos
                            switch(position){
                                case "center":
                                    position="C"
                                    break;
                                case "right_defender":
                                    position="RD"
                                    break;
                                case "left_defender":
                                    position="LD"
                                    break;
                                case "right_wing":
                                    position="RW"
                                    break;
                                case "left_wing":
                                    position="LW"
                                    break;
                                case "goalkeeper":
                                    position="GK"
                                    break;

                            }

                            let line_=""
                            switch(line["@attributes"].name){
                                case "n1":
                                    line_="L1"
                                    break;
                                case "n2":
                                    line_="L2"
                                    break;
                                case "n3":
                                    line_="L3"
                                    break;
                                case "n4":
                                    line_="L4"
                                    break;
                            }


                            let playerObj = {
                                id:player["@attributes"].playerId,
                                pos:position,
                                line:line_,
                                tactic:tactic["@attributes"].name,
                            };
                            if (!playersTacticsNT.has(player["@attributes"].playerId)) {
                                playersTacticsNT.set(player["@attributes"].playerId, [playerObj]);
                            } else {
                                playersTacticsNT.get(player["@attributes"].playerId).push(playerObj);
                            }

                        });

                    }
                    //if(line["@attributes"].name


                    /*    let y_=(0.328*parseFloat(player["@attributes"].y)) - 1.96
                        let position=player["@attributes"].pos
                        switch(position){
                            case "subst mid":
                                position="Su, Mf"
                                break;
                            case "subst att":
                                position="Su, St"
                                break;
                            case "subst def":
                                position="Su, De"
                                break;
                            case "subst gk":
                                position="Su, Gk"
                                break;
                            case "subst ext":
                                position="Su"
                                break
                            case "gk":
                                position="Gk"
                                break;

                        }
                        let playerObj = {
                            id:player["@attributes"].playerId,
                            pos:position,
                            tactic:tactic["@attributes"].name,
                            y:y_,
                            yO:player["@attributes"].y
                        };
                        if (!playersTacticsNT.has(player["@attributes"].playerId)) {
                            playersTacticsNT.set(player["@attributes"].playerId, [playerObj]);
                        } else {
                            playersTacticsNT.get(player["@attributes"].playerId).push(playerObj);
                        }*/



                });
            });
        }
        GM_setValue("playersTacticsNT"+window.sport, JSON.stringify([...playersTacticsNT]));
    }
    //NT tactics page
    function insertTacticsOnPlayersPageNT(){
        let elementos1 = document.getElementsByClassName('playerContainer');
        for (let i = 0; i < elementos1.length; i++) {
            let id = elementos1[i].querySelector('.player_id_span').textContent;




            let skill_vals= elementos1[i].querySelectorAll(".skillval");

            skill_vals.forEach(skill => {
                let skillValue = skill.querySelectorAll("span")
                let valor = parseInt(skillValue[0].innerHTML, 10);
                let dataToInsert = '<div class="skill" style="white-space: nowrap; font-size:0;padding: 0 0 0 4px;">'
                for (let i = 0; i < valor; i++) {
                    if (skillValue[0].classList.contains('maxed')) {
                        dataToInsert += maxed_imgs.get('maxed_'+window.sport)
                    } else {
                        dataToInsert += maxed_imgs.get('unmaxed_'+window.sport)
                    }

                }
                let balls_td = skill.previousElementSibling;
                balls_td.querySelector("#container").innerHTML=dataToInsert

            });



            const divs = elementos1[i].querySelectorAll("div.floatLeft");
            let lastDiv = divs[divs.length - 1];
            let txt=`<div class="tactics-block tactics-block-responsive"><strong>On tactics:</strong><br>`
            let tactics = playersTacticsNT.get(id);
            let flag=false
            if (tactics) {
                flag=true
                let showed = new Set();
                tactics.forEach((tactic) => {
                    if(window.sport==="soccer"){
                        txt+='<a class="player_tactic gradientSunriseIcon" href="/?p=national_teams&sub=tactics&type=national_team">'+tactic.tactic.toUpperCase()+' ( <span title="">'+tactic.pos+'</span> )</a>'
                    }else{
                        if(tactic.pos==="GK"){
                            if(!showed.has(tactic.tactic.toUpperCase())){
                                txt+='<a class="player_tactic gradientSunriseIcon" href="/?p=national_teams&sub=tactics&type=national_team">'+tactic.tactic.toUpperCase()+'( <span title="">'+tactic.pos+'</span> )</a>';
                            }
                            showed.add(tactic.tactic.toUpperCase())
                        }else{
                            txt+='<a class="player_tactic gradientSunriseIcon" href="/?p=national_teams&sub=tactics&type=national_team">'+tactic.tactic.toUpperCase()+' ( <span title="">'+tactic.line+": "+tactic.pos+'</span> )</a>'
                        }
                    }
                });
            }
            txt+="</div>"
            if (lastDiv && flag) {
                lastDiv.innerHTML =txt;
            }
        }
    }
    //NT Search page
    function insertNTSearchForm(){

        if(document.getElementById("stxFilterBar")) return;


        let txt = `
</br></br><div class="stx-filter-bar" id="stxFilterBar">


<div class="stx-range-wrap">
  <label>Age</label>
  <div class="stx-range-row">
    <div class="stx-field">
      <select id="stxAgeMin">
      <option value="16" selected>16</option>
<option value="17">17</option>
<option value="18">18</option>
<option value="19">19</option>
<option value="20">20</option>
<option value="21">21</option>
<option value="22">22</option>
<option value="23">23</option>
<option value="24">24</option>
<option value="25">25</option>
<option value="26">26</option>
<option value="27">27</option>
<option value="28">28</option>
<option value="29">29</option>
<option value="30">30</option>
<option value="31">31</option>
<option value="32">32</option>
<option value="33">33</option>
<option value="34">34</option>
<option value="35">35</option>
<option value="36">36</option>
<option value="37">37</option>
<option value="38">38</option>
<option value="39">39</option>
<option value="40">40</option>
      </select>
    </div>
    <span style="color:black;font-size:11px">–</span>
    <div class="stx-field">
      <select id="stxAgeMax">
      <option value="16">16</option>
<option value="17">17</option>
<option value="18">18</option>
<option value="19">19</option>
<option value="20">20</option>
<option value="21">21</option>
<option value="22">22</option>
<option value="23">23</option>
<option value="24">24</option>
<option value="25">25</option>
<option value="26">26</option>
<option value="27">27</option>
<option value="28">28</option>
<option value="29">29</option>
<option value="30">30</option>
<option value="31">31</option>
<option value="32">32</option>
<option value="33">33</option>
<option value="34">34</option>
<option value="35">35</option>
<option value="36">36</option>
<option value="37">37</option>
<option value="38">38</option>
<option value="39">39</option>
<option value="40" selected>40</option>
      </select>
    </div>
  </div>
</div>



  <div class="stx-field">
    <label>Min. Value</label>
    <input type="text" id="stxMinValue" min="0" placeholder="0">
  </div>
  <div class="stx-field">
    <label>Min. Salary</label>
    <input type="text" id="stxMinSalary" min="0" placeholder="0">
  </div>
  <div class="stx-field">
    <label>Min. Cost</label>
    <input type="text" id="stxMinCost" min="0" placeholder="0">
  </div>
    <div class="stx-field">
    <label>Order</label>
    <select id="stxOrderBy">
      <option value="valor">Value</option>
      <option value="salario">Salary</option>
      <option value="transfer_value">Transfer Cost</option>
    </select>
  </div>

   <div class="stx-field">
    <label>NT Players</label>
    <input class="statsxente" type="checkbox" id="ntPlayers" checked/>
  </div>

    <div class="stx-field">
    <label>U21 NT Players</label>
    <input class="statsxente" type="checkbox" id="u21ntPlayers" checked/>
  </div>


  <button class="stx-btn-nt" id="stxBtnBuscar">Search</button>
</div>
`;


        document.getElementById("searchBtn")
            ?.insertAdjacentHTML("afterend", txt);


        document.getElementById("stxBtnBuscar").addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            searchNTPlayers()
        });




        /*document.getElementById('stxAgeMin').addEventListener('input', stxUpdateRange);
        document.getElementById('stxAgeMax').addEventListener('input', stxUpdateRange);
        stxUpdateRange();*/


    }
    //Profile and team page h2h
    async function fetchH2HMatches(rival_tid, limit) {
        const params = new URLSearchParams();
        params.append("type", "played");
        params.append("hidescore", "false");
        params.append("selectType", "all");
        params.append("limit", limit);
        params.append("tid1", GM_getValue(window.sport + "_team_id"));
        params.append("tid2", rival_tid);

        const response = await fetch("https://www.managerzone.com/ajax.php?p=matches&sub=list&sport=" + window.sport, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: params.toString()
        });
        const text = await response.text();
        let jsonResponse = JSON.parse(text);
        let flag = false
        if (jsonResponse["list"].includes("?p=match&sub=stats&tid=")) {
            flag = true
        }
        return flag;
    }
    //Team page
    async function teamPage() {

        let divToInserT = document.getElementById("streakAndCupInfo")
        let clase = "loader-" + window.sport
        divToInserT.innerHTML =
            "</br>" +
            "<div id='hp_loader'>" +
            "<div style='text-align:center;'><b>Loading...</b></div>" +
            "<div id='loader' class='" + clase + "' style='height:25px'></div>" +
            "</div>" +
            divToInserT.innerHTML;


        let u23_type = "", u21_type = "", u18_type = ""
        let team_name_div = document.getElementsByClassName("teamDataText clippable");
        const team_name = encodeURI(team_name_div[0].textContent)
        let team_id = ""
        let urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('tid')) {
            team_id = urlParams.get("tid")
        } else {





            if (window.sport === "soccer") {
                if ((GM_getValue("soccer_team_id") === undefined) || (GM_getValue("soccer_team_id") === "")) {
                    let div = document.getElementById("infoAboutTeam")
                    let dds = div.getElementsByTagName("dd")
                    let spans = dds[0].getElementsByTagName("span")
                    let raw_id = spans[2].innerText
                    let id = raw_id.replace(')', '')
                    id = id.replace('(', '')
                    GM_setValue("soccer_team_id", id)
                }
                team_id = GM_getValue("soccer_team_id")
            } else {
                if ((GM_getValue("hockey_team_id") === undefined) || (GM_getValue("hockey_team_id") === "")) {
                    let div = document.getElementById("infoAboutTeam")
                    let dds = div.getElementsByTagName("dd")
                    let spans = dds[0].getElementsByTagName("span")
                    let raw_id = spans[2].innerText
                    let id = raw_id.replace(')', '')
                    id = id.replace('(', '')
                    GM_setValue("hockey_team_id", id)
                }
                team_id = GM_getValue("hockey_team_id")
            }

        }
        let h2hMax = false
        let h2h12 = false
        if (urlParams.has('tid')) {
            h2hMax = await fetchH2HMatches(urlParams.get("tid"), "max")
            if (h2hMax) {
                h2h12 = await fetchH2HMatches(urlParams.get("tid"), "2")
            }
        }

        let main_div = document.getElementById("infoAboutTeam")
        let dds = main_div.querySelectorAll('dd');

        dds.forEach(dd => {
            let as = dd.querySelectorAll('a');
            if (as.length > 0) {
                let href = as[0].getAttribute('href');
                let urlParams = new URLSearchParams(href.split('?')[1]);
                let type = urlParams.get('type');
                if (type.includes("u23")) {
                    u23_type = window.cats[type]
                }
                if (type.includes("u21")) {
                    u21_type = window.cats[type]
                }
                if (type.includes("u18")) {
                    u18_type = window.cats[type]
                }
            }
        });

        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_detailed_teams.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + "&idEquipo=" + team_id,
            headers: {
                "Content-Type": "application/json"
            },
            onerror: function () {
                notifySnackBarError("Detailed Teams");
            },
            onload: function (response) {

                let jsonResponse = JSON.parse(response.responseText);

                let aux = team_id

                let top = "TOP 11"

                if (window.sport === "hockey") {
                    top = "TOP 21"
                }

                getDeviceFormat()
                let teamTable = '<div style="width:100%; display: block;justify-content: center;align-items: center;max-height: 100%; text-align: center;">'
                let style = "max-width: 100%; overflow-x: auto; display: block; width:100%;"
                if (window.stx_device === "computer") {
                    style = ""
                }
                teamTable += '<table class="matchValuesTable" style="' + style + '"><thead><tr>'
                teamTable += '<th id=thTransparent0 style="background-color:transparent; border:0;"></th>'
                teamTable += '<th style="border-top-left-radius: 5px;">Value</th><th>LM Value</th>'
                teamTable += '<th>Tranfers Cost</th>'
                teamTable += '<th>LM Tranfers Cost</th>'
                teamTable += '<th >' + top + '</th><th>ELO</th>'
                teamTable += '<th>ELO Pos</th>'
                teamTable += '<th>Age</th>'
                teamTable += '<th>Salary</th>'
                teamTable += '<th>Players</th>'
                teamTable += '<th style="border-top-right-radius: 5px;"></th>'
                teamTable += '</tr></thead><tbody>'
                let valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor']))
                let valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSenior']))
                let valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11']))
                let cost = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['transfer_value']))
                let costLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['tmvalueSenior']))
                let elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo']))
                let edad = Number.parseFloat(jsonResponse[aux]['edad']).toFixed(2)
                let salario = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['salario']))
                let numJugs = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['numJugadores']))
                let bgcolor="white"
                teamTable += '<tr><th style="border-top-left-radius: 5px;">Senior</th>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valorLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + cost + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + costLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor11 + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + elo + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + jsonResponse[aux]['elo_pos'] + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + edad + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + salario + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + numJugs + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="cursor:pointer;" id="seniorButton" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'

                teamTable += '</td></tr>'

                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor23']))
                valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSUB23']))
                valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11_23']))
                elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo23']))
                edad = Number.parseFloat(jsonResponse[aux]['age23']).toFixed(2)
                cost = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['transfer_value23']))
                salario = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['salary23']))
                numJugs = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['players23']))
                costLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['tmvalueSUB23']))
                /*teamTable += '<tr><th>U23</th><td>' + valor + '</td><td>' + valorLM + '</td><td>' + valor11 + '</td><td>' + elo + '</td>'
                teamTable += '<td>' + jsonResponse[aux]['elo23_pos'] + '</td><td>' + edad + '</td><td>' + salario + '</td>'
                teamTable += '<td>' + numJugs + '</td>'
                teamTable += '<td style="border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="cursor:pointer;" id="sub23Button" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'
                teamTable += '</td></tr>'*/

                teamTable += '<tr><th>U23</th>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valorLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + cost + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + costLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor11 + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + elo + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + jsonResponse[aux]['elo23_pos'] + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + edad + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + salario + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + numJugs + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="cursor:pointer;" id="sub23Button" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'
                teamTable += '</td></tr>'



                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor21']))
                valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSUB21']))
                valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11_21']))
                elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo21']))
                edad = Number.parseFloat(jsonResponse[aux]['age21']).toFixed(2)
                salario = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['salary21']))
                numJugs = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['players21']))
                costLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['tmvalueSUB21']))
                cost = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['transfer_value21']))
                /*teamTable += '<tr><th>U21</th><td>' + valor + '</td><td>' + valorLM + '</td><td>' + valor11 + '</td><td>' + elo + '</td>'
                teamTable += '<td>' + jsonResponse[aux]['elo21_pos'] + '</td><td>' + edad + '</td><td>' + salario + '</td>'
                teamTable += '<td>' + numJugs + '</td>'
                teamTable += '<td style="border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="cursor:pointer;" id="sub21Button" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'
                teamTable += '</td></tr>'*/

                teamTable += '<tr><th>U21</th>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valorLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + cost + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + costLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + valor11 + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + elo + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + jsonResponse[aux]['elo21_pos'] + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + edad + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + salario + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';">' + numJugs + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="cursor:pointer;" id="sub21Button" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'
                teamTable += '</td></tr>'




                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor18']))
                valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSUB18']))
                valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11_18']))
                elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo18']))
                edad = Number.parseFloat(jsonResponse[aux]['age18']).toFixed(2)
                salario = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['salary18']))
                numJugs = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['players18']))
                teamTable += '<tr><th style="border-bottom-left-radius: 5px;">U18</th>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valor + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valorLM + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">0</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">0</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valor11 + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + elo + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + jsonResponse[aux]['elo18_pos'] + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + edad + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+';border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + salario + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + numJugs + '</td>'
                teamTable += '<td style="background-color:'+bgcolor+'; border-radius: 0 0 10px 0; border-bottom:1px solid ' + GM_getValue("bg_native") + '; border-right:1px solid ' + GM_getValue("bg_native") + ';">'
                teamTable += '<img alt="" style="background-color:'+bgcolor+'; cursor:pointer;" id="sub18Button" src="https://statsxente.com/MZ1/View/Images/detail.png" width="20px" height="20px"/>'
                teamTable += '</td></tr>'
                teamTable += '<tr><td colspan=10>'
                teamTable += '<button class="btn-save" style="width:8.5em; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native")
                teamTable += '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="eloHistoryButton"><i class="bi bi-clock-history"'
                teamTable += ' style="font-style:normal;"> ELO History</i></button>'

                if (h2h12) {
                    teamTable += ' <button class="btn-save" style="width:8.5em; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native")
                    teamTable += '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="h2hButton"><i class="bi bi-trophy-fill"'
                    teamTable += ' style="font-style:normal;"> H2H Matches</i></button>'
                }

                if ((!h2h12) && (h2hMax)) {
                    teamTable += "</br></br><div style='padding: 5px;display:flex;align-items:center;justify-content:center;font-weight:600;margin:0 auto;border-radius:4px;width:50%;background-color:#AD4039;color:" + GM_getValue("color_native") + ";gap:6px;'>";
                    teamTable += "<img src='https://statsxente.com/MZ1/View/Images/idea.png' width='15' height='15'/>";
                    teamTable += "<span>H2H matches found</span>";
                    teamTable += "</div>"
                }

                teamTable += '</tr>'
                teamTable += '</tbody></table></div>'


                let color = GM_getValue("bg_native")
                let darkerColor = darkenColor(color, 25);

                document.styleSheets[0].insertRule(
                    '.btn-save:hover { background-color: ' + darkerColor + ' !important; }',
                    document.styleSheets[0].cssRules.length
                );




                let divToInserT = document.getElementById("streakAndCupInfo")
                //divToInserT.innerHTML = teamTable + divToInserT.innerHTML
                divToInserT.insertAdjacentHTML('afterbegin', teamTable)


                if(document.getElementById("hp_loader")){document.getElementById("hp_loader").remove()}



                if (h2h12) {
                    document.getElementById("h2hButton").addEventListener('click', function () {
                        let link = `https://statsxente.com/MZ1/Functions/loadTeamsCompareData.php?idioma=${window.lang}&tid1=${GM_getValue(window.sport + "_team_id")}&sport=${window.sport}&tid2=${team_id}&type=all&range=12&senior=yes&sub23=yes&sub21=yes&sub18=yes&fecha_inicio=-1&fecha_fin=-1`
                        openWindow(link, 0.95, 1.25);
                    });
                }


                document.getElementById("eloHistoryButton").addEventListener('click', function () {
                    let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=elo_history&team_id=" + team_id + "&sport=" + window.sport
                    openWindow(link, 0.95, 1.25);
                });



                document.getElementById("seniorButton").addEventListener('click', function () {
                    let link = "https://www.statsxente.com/MZ1/Functions/tamper_teams_stats.php?team_id=" + team_id +
                        "&category=senior&elo_category=SENIOR&sport=" + window.sport + "&idioma=" + window.lang + "&team_name="
                        + team_name + "&divisa=" + GM_getValue("currency")
                    openWindow(link, 0.95, 1.25);
                });
                document.getElementById("sub23Button").addEventListener('click', function () {
                    let link = "https://www.statsxente.com/MZ1/Functions/tamper_teams_stats.php?team_id=" + team_id +
                        "&category=" + u23_type + "&elo_category=U23&sport=" + window.sport + "&idioma=" + window.lang + "&team_name="
                        + team_name + "&divisa=" + GM_getValue("currency")
                    openWindow(link, 0.95, 1.25);
                });

                document.getElementById("sub21Button").addEventListener('click', function () {
                    let link = "https://www.statsxente.com/MZ1/Functions/tamper_teams_stats.php?team_id=" + team_id +
                        "&category=" + u21_type + "&elo_category=U21&sport=" + window.sport + "&idioma=" + window.lang + "&team_name="
                        + team_name + "&divisa=" + GM_getValue("currency")
                    openWindow(link, 0.95, 1.25);
                });


                document.getElementById("sub18Button").addEventListener('click', function () {
                    let link = "https://www.statsxente.com/MZ1/Functions/tamper_teams_stats.php?team_id=" + team_id +
                        "&category=" + u18_type + "&elo_category=U18&sport=" + window.sport + "&idioma=" + window.lang + "&team_name="
                        + team_name + "&divisa=" + GM_getValue("currency")
                    openWindow(link, 0.95, 1.25);
                });



                const thElements = document.querySelectorAll('table.matchValuesTable th');
                thElements.forEach(th => {
                    th.style.backgroundColor = GM_getValue("bg_native");
                    th.style.color = GM_getValue("color_native");
                });
                document.getElementById("thTransparent0").style.backgroundColor = "transparent";

                if (window.stx_device === "computer") {
                    const img = document.getElementById("team-stadium-wrapper").querySelector('img[src*="sponsors"]');
                    if(img){
                        const winBackLight = img.closest('.win_back_light');
                        const rootDiv = winBackLight.parentElement;
                        const table = document.querySelector('.matchValuesTable');
                        checkOverlap(rootDiv,table);
                    }
                }

            }
        });









    }
    //Last matches forfeits
    function lastMatchesForfeit(){
        let elems = document.getElementsByClassName("bold score-cell-wrapper textCenter flex-grow-0");
        Array.from(elems).forEach(function (elem) {
            let links = elem.getElementsByClassName('score-hidden gray');
            let href = links[0].getAttribute('href');
            let urlParams = new URLSearchParams(href.split('?')[1]);
            let mid = parseInt(urlParams.get('mid'));
            let result = elem.getElementsByClassName('score-shown');
            let marcador = result[0].textContent.replace(/\s+/g, '');
            if (['5-0', '0-5', '0-0'].includes(marcador)) {
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: 'https://statsxente.com/MZ1/Functions/tamper_forfeit.php?sport='+window.sport+'&match_id='+mid,
                    onload: function (res) {
                        const data = JSON.parse(res.responseText);
                        if (data.response === true) {
                            result[0].style.backgroundImage = 'repeating-linear-gradient(45deg, rgba(225,225,225,0.65) 0 6px, transparent 6px 12px)';
                        }
                    }
                });
            }
        });

    }
    //Last matches page
    function lastMatchesELO() {
        let urlParamsAux = new URLSearchParams(window.location.search);
        let selectElements = document.getElementsByName('limit');
        if (selectElements.length > 0) {
            let selectElement = selectElements[0];
            selectElement.addEventListener('change', function () {
                if ((!urlParamsAux.has('tid')) && (GM_getValue("tacticsResultsFlag"))) {
                    setTimeout(function () { waitToDOM(tactisResumeData, ".group", 0, 7000) }, 100);

                }

                if (GM_getValue("eloNextMatchesFlag")) {
                    //waitToDOM(nextMatches, ".group", 0,7000)
                }
                if (GM_getValue("eloPlayedMatchesFlag")) {
                    waitToDOM(lastMatchesELO, ".group", 0, 7000)
                }


                if (GM_getValue("forfeitMatches")) {
                    waitToDOM(lastMatchesForfeit, ".group", 0, 7000)
                }
            });
        }
        selectElements = document.getElementsByName('selectType');
        if (selectElements.length > 0) {
            let selectElement = selectElements[0];
            selectElement.addEventListener('change', function () {
                if ((!urlParamsAux.has('tid')) && (GM_getValue("tacticsResultsFlag"))) {
                    setTimeout(function () { waitToDOM(tactisResumeData, ".group", 0, 7000) }, 100);
                }
                if (GM_getValue("eloNextMatchesFlag")) {
                    //waitToDOM(nextMatches, ".group", 0,7000)
                }
                if (GM_getValue("eloPlayedMatchesFlag")) {
                    waitToDOM(lastMatchesELO, ".group", 0, 7000)
                }


                if (GM_getValue("forfeitMatches")) {
                    waitToDOM(lastMatchesForfeit, ".group", 0, 7000)
                }

            });
        }


        const today = new Date();

        today.setDate(today.getDate() + 2);
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        let finalDate = `${year}-${month}-${day}`;

        let initialDate = "undefined"



        let elems = document.getElementsByClassName("group");
        Array.from(elems).forEach(function (elem) {
            let limpio = elem.innerText.replace(/\([^)]*\)/g, '').trim();
            initialDate = getParsedValidDateText(limpio);
        });

        getUsernameData()


        let team_id
        let urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('tid')) {
            team_id = urlParams.get("tid")
        } else {

            if (window.sport === "soccer") {
                team_id = GM_getValue("soccer_team_id")
            } else {
                team_id = GM_getValue("hockey_team_id")
            }

            if (team_id === undefined) {
                team_id = document.getElementById("tid1").value
            }

        }

        let clase = "loader-" + window.sport
        elems = document.getElementsByClassName("bold score-cell-wrapper textCenter flex-grow-0");
        Array.from(elems).forEach(function (elem) {
            elem.innerHTML += "</br><div id='hp_loader' class='" + clase + "'></div>"

        });



        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_elo_matches.php?stx_u="+GM_getValue("stx_u","")+"&sport=" + window.sport + "&team_id=" + team_id + "&initial_date=" + initialDate + "&final_date=" + finalDate,
            headers: {
                "Content-Type": "application/json"
            },
            onerror: function () { notifySnackBarError("ELO Played Matches") },
            onload: function (response) {
                let jsonResponse = JSON.parse(response.responseText);
                let elems = document.getElementsByClassName("bold score-cell-wrapper textCenter flex-grow-0");

                Array.from(elems).forEach(function (elem) {

                    let links = elem.getElementsByClassName('score-hidden gray');




                    let href = links[0].getAttribute('href');
                    let urlParams = new URLSearchParams(href.split('?')[1]);
                    let mid = parseInt(urlParams.get('mid'));

                    if (mid in jsonResponse) {

                        let diff = jsonResponse[mid]['score'] - jsonResponse[mid]['old_score']
                        diff = diff.toFixed(2)

                        let symbol = "";
                        let status = "down";
                        if (diff > 0) {
                            symbol = "+";
                            status = "up";
                        }

                        elem.innerHTML += "<div id='showELOChange' style='display: flex;align-items: center;'>" + symbol + diff + "<img alt='' src='https://statsxente.com/MZ1/View/Images/" + status + ".png' width='10px' height='10px'/></div>";
                    }


                });

                const elementos = document.querySelectorAll('.' + clase);
                elementos.forEach(elemento => elemento.remove());

            }



        });






    }
    //Federation clash page
    function clash() {

        let badges = document.getElementsByClassName("fed_badge");
        let regex = /fid=(\d+)/;
        let srcLocal = badges[0].getAttribute('src');
        let local_id = srcLocal.match(regex);
        let src_away = badges[1].getAttribute('src');
        let away_id = src_away.match(regex);
        let names = document.getElementsByClassName("name-score text-ellipsis")
        let homeName = encodeURIComponent(names[0].innerText)
        let awayName = encodeURIComponent(names[1].innerText)
        let elems = document.getElementsByClassName("top-pane__deadline");
        let tabla = elems[0]
        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_federations_clash_data.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + "&home=" + local_id[1] + "&away=" + away_id[1],
            headers: {
                "Content-Type": "application/json"
            },
            onerror: function () {
                notifySnackBarError("Federations Data");
            },
            onload: function (response) {
                let jsonResponse = JSON.parse(response.responseText);



                let contenidoNuevo = "</br></br><table class='hitlist challenges-list' style='width:45%; margin: 0 auto; table-layout:unset; border-collapse:collapse; padding: 7px;'><thead><tr>"
                contenidoNuevo += "<th style='border-top-left-radius: 5px; padding: 5px; font-weight: bold;'>Clash Compare</td>"
                contenidoNuevo += "<th style='border-top-right-radius: 5px; padding: 5px; font-weight: bold;'>Clash Matcher</td></tr>"
                contenidoNuevo += "</thead><tr><td style='border-bottom-left-radius: 5px; background-color:#ffffe5; padding: 5px;'><img alt='' id=clashCompare src='https://www.statsxente.com/MZ1/View/Images/clash_compare.png' style='width:45px; height:45px; cursor:pointer;'/></center></td>"
                contenidoNuevo += ""
                contenidoNuevo += "<td style='border-bottom-right-radius: 5px; background-color:#ffffe5; padding: 5px;'><img alt='' id=clashMatcher src='https://www.statsxente.com/MZ1/View/Images/clash_icon.png' style='width:45px; height:45px; cursor:pointer;'/></center></td>"
                contenidoNuevo += "</tr></table></center></br>";
                contenidoNuevo += "<table style='width:65%;margin: 0 auto; table-layout:unset;' class='hitlist challenges-list'><thead><tr>"
                let valueKey = "Value TOP21"
                if (window.sport === "soccer") {
                    valueKey = "Value TOP11"
                }

                contenidoNuevo += "<th colspan='2'>Rank</th><th>Value</th><th>" + valueKey + "</th><th>LM Value</th><th>ELO Score</th></tr></thead>"
                contenidoNuevo += "<tbody>"

                contenidoNuevo += "<tr class='odd'>"

                contenidoNuevo += "<td style='text-align:right;'><img alt='' src='https://www.managerzone.com/dynimg/pic.php?type=federation&fid=" + local_id[1] + "&size=medium&sport=" + window.sport + "' width=35px height=35px/></td>"
                contenidoNuevo += "<td style='text-align:left;'>#" + jsonResponse[local_id[1]]["table_index"] + "</td>"

                let valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[local_id[1]]["value"]))
                contenidoNuevo += "<td style='margin: 0 auto;'>" + valor + "</td>"
                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[local_id[1]]["valueTOP"]))
                contenidoNuevo += "<td style='margin: 0 auto;'>" + valor + "</td>"
                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[local_id[1]]["valueLM"]))
                contenidoNuevo += "<td style='margin: 0 auto;'>" + valor + "</td>"
                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[local_id[1]]["elo"]))
                contenidoNuevo += "<td style='margin: 0 auto;'>" + valor + "</td>"

                contenidoNuevo += "</tr>"

                contenidoNuevo += "<tr class='even'>"
                contenidoNuevo += "<td style='text-align:right;'><img alt='' src='https://www.managerzone.com/dynimg/pic.php?type=federation&fid=" + away_id[1] + "&size=medium&sport=" + window.sport + "' width=35px height=35px/></td>"
                contenidoNuevo += "<td style='text-align:left;'>#" + jsonResponse[away_id[1]]["table_index"] + "</td>"


                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[away_id[1]]["value"]))
                contenidoNuevo += "<td style='margin: 0 auto;'>" + valor + "</td>"
                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[away_id[1]]["valueTOP"]))
                contenidoNuevo += "<td style='margin: 0 auto;'>" + valor + "</td>"
                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[away_id[1]]["valueLM"]))
                contenidoNuevo += "<td style='margin: 0 auto;'>" + valor + "</td>"
                valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[away_id[1]]["elo"]))
                contenidoNuevo += "<td style='margin: 0 auto;'>" + valor + "</td>"

                contenidoNuevo += "</tr>"

                contenidoNuevo += "</tbody>"
                contenidoNuevo += "</table></center>"
                tabla.insertAdjacentHTML('beforeend', contenidoNuevo)

                document.getElementById("clashCompare").addEventListener('click', function () {
                    let link = "https://statsxente.com/MZ1/Functions/loadClashFederationData.php?tamper=yes&fid=" + local_id[1] + "&fid1=" + away_id[1] + "&fede=" + homeName + "&fede1=" + awayName + "&idioma=" + window.lang + "&divisa=" + GM_getValue("currency") + "&sport=" + window.sport;
                    openWindow(link, 0.95, 1.25);
                });

                document.getElementById("clashMatcher").addEventListener('click', function () {
                    let link = "https://statsxente.com/MZ1/View/tamper_clashMatcher.php?fid=" + local_id[1] + "&fid1=" + away_id[1] + "&idioma=" + window.lang + "&divisa=" + GM_getValue("currency") + "&sport=" + window.sport;
                    openWindow(link, 0.95, 1.25);
                });

                names[0].innerText = "(#" + jsonResponse[local_id[1]]["table_index"] + ")" + names[0].innerText;
                names[1].innerText = "(#" + jsonResponse[away_id[1]]["table_index"] + ")" + names[1].innerText;




















                let tables = document.querySelectorAll('.hitlist');
                let table = tables[2]
                if (window.stx_device === "computer") {
                    const thead = table.querySelector("thead");
                    if (thead.children.length === 0) {
                        const th1 = document.createElement("th");
                        th1.innerText = "Equipo";
                        const th2 = document.createElement("th");
                        th2.innerText = "Resultado";
                        const nuevaFila = document.createElement("tr");
                        nuevaFila.appendChild(th1);
                        nuevaFila.appendChild(th2);
                        thead.appendChild(nuevaFila);
                    }

                }




                const colCount = table.rows[0].cells.length;

                let eloCol = 0
                let lmCol = 1
                if (colCount > 2) {

                    eloCol = 5
                    lmCol = 6

                }


                table.id = "clash_table";
                let contIds = 0
                let linkIds = ""
                let teamNameElement = ""

                let index_init = 0
                if (window.stx_device === "computer") {
                    index_init = 1
                }


                for (let i = index_init; i < table.rows.length; i++) {
                    let row = table.rows[i];
                    if (window.stx_device === "computer") {
                        let thirdColumnCell = row.cells[eloCol];
                        teamNameElement = thirdColumnCell.querySelector('.team-name');

                        let href = teamNameElement.getAttribute('href');
                        let urlParams = new URLSearchParams(href.split('?')[1]);
                        let tid = urlParams.get('tid');
                        linkIds += "&idEquipo" + contIds + "=" + tid
                        contIds++

                    } else {
                        let flexs_elements = row.querySelector('.flex-grow-1');
                        if (flexs_elements) {
                            let as = flexs_elements.getElementsByTagName("a")
                            let team_data = extractTeamData(as)


                            linkIds += "&idEquipo" + contIds + "=" + team_data[0]
                            contIds++


                        }

                    }

                }

                GM_xmlhttpRequest({
                    method: "GET",
                    url: "https://statsxente.com/MZ1/Functions/tamper_teams.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + linkIds,
                    headers: {
                        "Content-Type": "application/json"
                    },
                    onerror: function () {
                        notifySnackBarError("Tamper Teams");
                    },
                    onload: function (response) {
                        let jsonResponse = JSON.parse(response.responseText);


                        let valor = 0
                        let tid = 0
                        if (window.stx_device === "computer") {
                            for (let i = 0; i < table.rows.length; i++) {
                                let row = table.rows[i];


                                if (i > 0) {

                                    let thirdColumnCell = row.cells[eloCol];
                                    let teamNameElement = thirdColumnCell.querySelector('.team-name');
                                    let href = teamNameElement.getAttribute('href');
                                    let urlParams = new URLSearchParams(href.split('?')[1]);
                                    tid = urlParams.get('tid');


                                }


                                let newCell1 = row.insertCell(eloCol);
                                if (i === 0) {

                                    let th = document.createElement('th');
                                    th.innerHTML = "ELO";
                                    th.style.width = "50px";
                                    th.id = "elo_th"
                                    newCell1.replaceWith(th);

                                } else {
                                    valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[tid]["elo"]))
                                    newCell1.innerHTML = valor;
                                }

                                let newCell = row.insertCell(lmCol);
                                if (i === 0) {

                                    let th1 = document.createElement('th');
                                    th1.innerHTML = "LM Value";
                                    th1.style.width = "80px";
                                    th1.id = "lm_th"
                                    newCell.replaceWith(th1);
                                } else {
                                    valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[tid]["valorUPSenior"]))
                                    newCell.innerHTML = valor;
                                }


                                if (eloCol === 0) {
                                    let rankCell = row.insertCell(eloCol);

                                    if (i === 0) {


                                        let th2 = document.createElement('th'); // Creamos un elemento 'th'
                                        th2.innerHTML = "Rank";
                                        th2.style.width = "50px";
                                        rankCell.replaceWith(th2);


                                    } else {
                                        rankCell.innerHTML = i

                                    }
                                }



                            }


                            if (eloCol === 0) {
                                eloCol++;
                                lmCol++;
                            }

                            document.getElementById("elo_th").addEventListener("click", function () {

                                ordenarTabla(eloCol, false, "clash_table", true);
                            });


                            document.getElementById("lm_th").addEventListener("click", function () {

                                ordenarTabla(lmCol, false, "clash_table", true);
                            });


                        } else {

                            //MOBILE VIEW

                            for (let i = 0; i < table.rows.length; i++) {
                                let row = table.rows[i];


                                let flexs_elements = row.querySelector('.flex-grow-1');
                                if (flexs_elements) {
                                    let as = flexs_elements.getElementsByTagName("a")
                                    let team_data = extractTeamData(as)
                                    let valor = new Intl.NumberFormat(window.userLocal).format(Number.parseFloat(jsonResponse[team_data[0]]["valorUPSenior"]).toFixed(0))
                                    let elo = new Intl.NumberFormat(window.userLocal).format(Number.parseFloat(jsonResponse[team_data[0]]["elo"]).toFixed(0))
                                    let txt = "<table><tr><td>LM Value</td><td>" + valor + "</td></tr><tr><td>ELO</td><td>" + elo + "</td></tr></table>"


                                    flexs_elements.innerHTML += txt
                                }


                            }

                        }

                    }



                });





            }

        });


    }
    //Player stats on Top Scorers table
    function playerStatsOnTopScores(table, link, valor, keyValue, teamId) {
        GM_xmlhttpRequest({
            method: "GET",
            url: link,
            headers: {
                "Content-Type": "application/json",
                "Cookie": document.cookie
            },
            withCredentials: true,
            onerror: function () {
                notifySnackBarError("Players stats");
            },
            onload: function (response) {
                let jsonResponse = JSON.parse(response.responseText);
                let cont = 0;
                let flag = false;

                let tbody = table.querySelectorAll("tbody");

                let thead = table.querySelectorAll("thead");
                let rows = thead[0].querySelectorAll("tr");
                if (rows[0].cells[3].id !== "position") {
                    flag = true;
                    rows[0].insertCell(5).innerHTML = '<div style="text-align: center;">Stats Xente</div>';
                    rows[0].insertCell(3).innerHTML = "Position";
                    rows[0].cells[3].id = "position";
                    rows[0].cells[3].style.textDecoration = "underline"

                }
                let ths = thead[0].querySelectorAll("th")
                let aTh = ths[4].querySelectorAll("a")
                aTh[0].textContent = keyValue

                tbody[0].querySelectorAll("tr").forEach(row => {
                    row.classList.remove('highlight_row');
                    if (row.style.display === "none") { row.style.display = "table-row" }

                    if (cont < jsonResponse.length) {
                        if (teamId > -1) {
                            if (teamId === jsonResponse[cont]["idEquipo"]) {
                                row.classList.add('highlight_row');
                            }
                        }
                        let tds = row.querySelectorAll("td");
                        let buttonData = '<div style="text-align: center;"><img alt="" id="stx_pl_' + jsonResponse[cont]["idJugador"] + '" src="https://statsxente.com/MZ1/View/Images/main_icon.png" style="cursor:pointer; width: 17px; height: 17px; border: none; vertical-align: middle; padding: 0 4px 0 0; margin: 0;"></div>'
                        let keyTable = 4;
                        let keyTable1 = 3;
                        if (flag) {
                            row.insertCell(3).innerHTML = "<img alt='' src='https://statsxente.com/MZ1/View/Images/" + jsonResponse[cont]["img"] + ".png' width='10px' height='10px'/> " + jsonResponse[cont]["posicion"];
                            row.insertCell(6).innerHTML = buttonData
                        } else {
                            tds[3].innerHTML = "<img alt='' src='https://statsxente.com/MZ1/View/Images/" + jsonResponse[cont]["img"] + ".png' width='10px' height='10px'/> " + jsonResponse[cont]["posicion"];
                            tds[6].innerHTML = buttonData
                            keyTable1 = 4;
                            keyTable = 5;
                        }


                        (function (currentId, currentTeamId, currentSport, lang, team_name, player_name) {
                            document.getElementById("stx_pl_" + currentId).addEventListener('click', function () {

                                let link = "https://statsxente.com/MZ1/Functions/tamper_player_stats.php?sport=" + currentSport
                                    + "&player_id=" + currentId + "&team_id=" + currentTeamId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency") +
                                    "&team_name=" + encodeURIComponent(team_name) + "&player_name=" + encodeURIComponent(player_name)
                                openWindow(link, 0.95, 1.25);
                            });
                        })(jsonResponse[cont]["idJugador"], jsonResponse[cont]["idEquipo"], window.sport, window.lang, jsonResponse[cont]["equipo"], jsonResponse[cont]["nombre"]);


                        //Player
                        let player = tds[1].getElementsByClassName("player_link")
                        player[0].textContent = jsonResponse[cont]["nombre"]
                        let as = tds[1].querySelectorAll("a");
                        as[0].href = "?p=players&pid=" + jsonResponse[cont]["idJugador"];
                        let images = tds[1].querySelectorAll("img");
                        images[0].src = "nocache-929/img/flags/12/" + jsonResponse[cont]["paisJugador"] + ".png";

                        //Team
                        let team = tds[2].querySelectorAll("a")
                        if (team.length === 0) {
                            tds[2].innerHTML = '<img title="Spain" src="https://www.managerzone.com/nocache-930/img/flags/12/es.png" width="12" height="12" style="border: none" alt="">&nbsp;<a href="/?p=team&amp;tid=771617" title="Xente" style="text-transform: uppercase;">STX</a>'
                        }
                        team = tds[2].querySelectorAll("a")
                        team[0].textContent = jsonResponse[cont]["equipo"]
                        images = tds[2].querySelectorAll("img");
                        images[0].src = "nocache-929/img/flags/12/" + jsonResponse[cont]["paisEquipo"] + ".png";
                        as = tds[2].querySelectorAll("a");
                        as[0].href = "?p=team&tid=" + jsonResponse[cont]["idEquipo"];
                        team[0].style.textTransform = "none"

                        //Played Matches
                        tds[keyTable1].innerHTML = jsonResponse[cont]["numPartidos"]

                        if (valor === "pos/numPartidos") {
                            let parsedValue = jsonResponse[cont][valor]
                            const minutos = Math.floor(parsedValue / 60);
                            const restoSegundos = parsedValue % 60;
                            tds[keyTable].innerHTML = `${String(minutos).padStart(2, '0')}:${String(restoSegundos).padStart(2, '0')}`
                        } else {

                            if (valor.includes("mins")) {
                                tds[keyTable].innerHTML = jsonResponse[cont][valor]
                            } else {


                                if ((valor.includes("*")) || (valor.includes("/")) || (valor.includes("nota")) || (valor.includes("dist"))) {

                                    tds[keyTable].innerHTML = jsonResponse[cont][valor].toFixed(2)
                                } else {
                                    tds[keyTable].innerHTML = jsonResponse[cont][valor]
                                }
                            }

                        }


                    } else {
                        row.style.display = 'none';
                    }

                    cont++;

                });



                deleteCols(table, 7)
                document.getElementById("hp_loader").remove()

            }


        });



    }
    //Show league positions history on league page
    async function leaguesHistory() {
        getDeviceFormat()
        let teamHistoryCache = []
        let urlParams2 = new URLSearchParams(window.location.search);
        let type = urlParams2.get("type")
        let id_busq
        if (type === "senior") {
            id_busq = "league_tab_pre_qual"
            if (!document.getElementById(id_busq)) {
                id_busq = "league_tab_qualification"
            }
        } else {
            id_busq = "league_tab_message_board"
        }

        let enlace1 = document.getElementById('league_tab_schedule');
        let href1 = enlace1.href;
        let url1 = new URL(href1);
        let league_id_search = url1.searchParams.get('sid');




        if (!document.getElementById("league_history")) {
            let a = document.getElementById(id_busq).parentElement
            let copia = a.cloneNode(true);
            if (type === "senior") {
                if (id_busq === "league_tab_pre_qual") {
                    let texto = document.getElementById(id_busq).innerHTML;
                    let season = texto.match(/S../g)
                    document.getElementById(id_busq).innerHTML = season + " Play-Off"
                }
            }


            let elementoEnCopia = copia.querySelector("#" + id_busq);
            elementoEnCopia.innerHTML = "History";
            elementoEnCopia.id = "league_history"
            elementoEnCopia.removeAttribute("href");
            a.insertAdjacentElement("afterend", copia)

            document.getElementById("league_navigation").addEventListener("click", function (e) {
                if ((e.target.id !== "league_history") && (e.target.parentNode.tagName === "LI") && (document.getElementById("ui-tabs-stats"))) {
                    document.getElementById("ui-tabs-stats").remove()
                }
            });

            document.getElementById("league_history").addEventListener("click", function (e) {
                e.preventDefault();
                let divs = document.querySelectorAll('div[id^="ui-tabs-"]');
                divs.forEach(div => {
                    div.style.display = "none";
                    div.setAttribute("aria-expanded", "false");
                    div.setAttribute("aria-hidden", "true");
                });


                let leagueNav = document.getElementById("league_navigation");

                if (leagueNav) {
                    let primerUl = leagueNav.querySelector("ul");
                    if (primerUl) {
                        let lis = primerUl.querySelectorAll("li");
                        let tercerLi = lis[2];
                        tercerLi.click()
                        lis.forEach(li => {
                            li.classList.remove("ui-state-active", "ui-tabs-active"); // quitar clases
                            li.setAttribute("aria-selected", "false");               // poner aria-selected a false
                        });
                    }
                }
                let clase = "loader-" + window.sport
                let loader =
                    "</br>" +
                    "<div id='hp_loader'>" +
                    "<div style='text-align:center;'><b>Loading...</b></div>" +
                    "<div id='loader' class='" + clase + "' style='height:25px'></div>" +
                    "</div>";

                let txt = `<div id="loader-history" class="ui-tabs-panel ui-widget-content ui-corner-bottom" aria-live="polite" aria-labelledby="league_tab_unavailable"
        role="tabpanel" aria-expanded="true" aria-hidden="false" style="display: block;"><div style="padding: 10px" id="squad_unavailable">
        <h3>League Positions History</h3>
				${loader}
</div></div>`

                document.getElementById("ui-tabs-4").insertAdjacentHTML("afterend", txt)
                GM_xmlhttpRequest({
                    method: "GET",
                    url: "https://statsxente.com/MZ1/Functions/tamper_league_history.php?stx_u="+GM_getValue("stx_u","")+"&league_id=" + league_id_search + "&type=" + type + "&sport=" + window.sport,
                    headers: {
                        "Content-Type": "application/json"
                    },
                    onerror: function () {
                        notifySnackBarError("Teams");
                    },
                    onload: function (response) {
                        document.getElementById("loader-history").remove()
                        document.getElementById("ui-tabs-4").insertAdjacentHTML("afterend", response.responseText)

                        document.getElementById("show_teams_history").style.color = GM_getValue("color_native")
                        document.getElementById("show_teams_history").style.backgroundColor = GM_getValue("bg_native")

                        document.getElementById("show_history_table").style.color = GM_getValue("color_native")
                        document.getElementById("show_history_table").style.backgroundColor = GM_getValue("bg_native")

                        document.getElementById("show_history_winners").style.color = GM_getValue("color_native")
                        document.getElementById("show_history_winners").style.backgroundColor = GM_getValue("bg_native")

                        document.getElementById("show_users_history").style.color = GM_getValue("color_native")
                        document.getElementById("show_users_history").style.backgroundColor = GM_getValue("bg_native")


                        document.querySelectorAll('.btn-save').forEach(btn => {
                            btn.style.backgroundColor = GM_getValue("bg_native");
                            btn.style.color = GM_getValue("color_native")
                        });

                        if (window.stx_device !== "computer") {
                            document.getElementById("league_history_table").classList.remove("hitlist-compact-list-included");
                            document.getElementById("league_history_table").style.maxWidth = "100%";
                            document.getElementById("league_history_table").style.overflowX = "auto";
                            document.getElementById("league_history_table").style.display = "block";
                            document.getElementById("league_history_table").style.width = "100%";

                        } else {
                            document.getElementById("league_history_table").style.width = "100%";
                        }

                        document.querySelectorAll('[id^="season_"]').forEach(el => {
                            el.addEventListener("click", function () {
                                let season = el.id.replace('season_', '');
                                let link = "https://statsxente.com/MZ1/Functions/showLeagueHistory.php?idLiga=" + league_id_search + "&l=" + window.lang + "&season=" + season + "&type=" + type + "&sport=" + window.sport
                                openWindow(link, 0.95, 0.8);
                            });
                        });



                        document.getElementById("show_teams_history").addEventListener("click", function () {

                            let elementos1 = document.querySelectorAll('[id^="stx_user_id_"]');
                            elementos1.forEach(el1 => {
                                el1.style.display = "none";
                            });

                            elementos1 = document.querySelectorAll('[id^="stx_team_id_"]');
                            elementos1.forEach(el1 => {
                                el1.style.display = "table-cell";

                            });
                        });

                        document.getElementById("show_history_table").addEventListener("click", function () {

                            let link="https://statsxente.com/MZ1/View/leaguesSeasonsHistory.php?stx_u="+GM_getValue("stx_u","")+"&league_id=" + league_id_search
                                + "&type=" + type + "&sport=" + window.sport+"&l="+window.lang
                            openWindow(link, 0.95, 1.25);


                        });

                        document.getElementById("show_history_winners").addEventListener("click", function () {

                            let link="https://statsxente.com/MZ1/View/leaguesSeasonsHistoryWinners.php?stx_u="+GM_getValue("stx_u","")+"&league_id=" + league_id_search
                                + "&type=" + type + "&sport=" + window.sport+"&l="+window.lang
                            openWindow(link, 0.95, 1.25);


                        });






                        document.getElementById("show_users_history").addEventListener("click", function () {



                            let elementos = document.querySelectorAll('[id^="stx_team_id_"]');


                            if (document.getElementById("show_users").value === "none") {
                                document.getElementById("show_users").value = "done"
                                elementos.forEach(el => {
                                    let team_td_id = el.id
                                    let user_td_id = team_td_id.replace("team", "user");
                                    let team_id_search = el.id.split("-")[1];

                                    document.getElementById(user_td_id).style.display = "table-cell"
                                    el.style.display = "none"

                                    let clase = document.getElementById(user_td_id).innerHTML
                                    let clase_loader = "loader-" + window.sport
                                    document.getElementById(user_td_id).innerHTML = "<div id='" + user_td_id + "_loader'></br><div style='width:50%; margin: 0 auto; text-align: center;'><div id='loader' class='" + clase_loader + "' style='height:15px'></div></div></div>";

                                    if (!teamHistoryCache[team_id_search]) {
                                        teamHistoryCache[team_id_search] = fetch("https://www.managerzone.com/xml/manager_data.php?sport_id=" + window.sport_id + "&team_id=" + team_id_search, {
                                            method: "GET",
                                            credentials: "include"
                                        })
                                            .then(response => response.text())
                                            .then(text => {
                                                let parser = new DOMParser();
                                                let xmlDoc = parser.parseFromString(text, "text/xml");
                                                let userData = xmlDoc.getElementsByTagName("UserData");
                                                let resultado = "mz_dummy_user"
                                                if (userData.length > 0) {
                                                    resultado = userData[0].getAttribute("username");
                                                }
                                                return resultado;
                                            })
                                            .catch(() => {
                                                notifySnackBarError("Manager Data");
                                                return "none";
                                            });
                                    }

                                    // Siempre usamos la promesa cacheada (nueva o existente)
                                    teamHistoryCache[team_id_search]
                                        .then((resultado) => {
                                            let flag = clase + " " + resultado;
                                            document.getElementById(user_td_id).innerHTML += flag;
                                            document.getElementById(user_td_id + "_loader").remove();
                                        })
                                        .catch(() => {
                                            document.getElementById(user_td_id + "_loader").remove();
                                        });
                                });



                            } else {

                                let elementos1 = document.querySelectorAll('[id^="stx_user_id_"]');
                                elementos1.forEach(el1 => {
                                    el1.style.display = "table-cell";
                                });

                                elementos1 = document.querySelectorAll('[id^="stx_team_id_"]');
                                elementos1.forEach(el1 => {
                                    el1.style.display = "none";
                                });


                            }




                        });




                    },
                });


            });

        }
    }
    // Show elo changes con calendars
    function calendarEloChange(type) {
        if (!GM_getValue("eloChangeCalendar")) { return }
        let enlaces = [], filtrados = []
        if ((type === "regular") || (type === "regular_calendar_league")) {

            enlaces = document.querySelectorAll('a[href*="p=match"]');
            filtrados = Array.from(enlaces).filter(a =>
                /\b\d+\s*-\s*\d+\b/.test(a.textContent) && !a.querySelector("img")
            );

        }



        let marginLeft = "-2px";
        if (type === "cup_matches") {

            enlaces = document.querySelectorAll('a[href*="p=match"]');
            filtrados = Array.from(enlaces).filter(a => {
                let tdSiguiente = a.closest("td")?.nextElementSibling;

                return tdSiguiente &&
                    /\b\d+\s*-\s*\d+\b/.test(tdSiguiente.textContent) &&
                    !a.querySelector("img");
            });

            marginLeft = "0px"

        }

        const mapa = new Map();
        for (const a of filtrados) {
            const url = new URL(a.href);
            const mid = url.searchParams.get("mid");

            if (mid) {
                mapa.set(mid, a);

            }
        }

        const mids = Array.from(mapa.keys()); // todos los mid
        const query = mids.join(","); // "123,456,789"
        const url = `https://statsxente.com/MZ1/Functions/tamper_elo_change_matches.php?stx_u=${GM_getValue("stx_u","")}&sport=${window.sport}&mids=${encodeURIComponent(query)}`;
        if (mids.length > 0) {
            getDeviceFormat()
            let fontSize = "inherit"
            if (window.stx_device === "mobile") {
                fontSize = "small"
            }
            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                headers: {
                    "Content-Type": "application/json"
                },
                onerror: function () {
                    notifySnackBarError("Teams");
                },
                onload: function (response) {
                    let changes = JSON.parse(response.responseText);

                    for (const [mid, a] of mapa) {
                        if (!document.getElementById("elo_" + mid)) {
                            let change = "-"

                            if (changes[mid]) {

                                change = new Intl.NumberFormat(window.userLocal, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2
                                }).format(Number.parseFloat(changes[mid]))
                            }


                            let disp = ""
                            if (type === "regular_calendar_league") {
                                disp = "display:flex;"
                            }


                            let txt = `<div id='elo_${mid}' style="${disp} align-items: center; float:right; margin-left: 5px;">`
                            txt += `<b style="margin-left: ${marginLeft}; margin-right:2px; font-size: ${fontSize}; font-weight: bold;">${change}</b>`

                            if (change !== "-") {
                                txt += '<img width="10px" height="10px" src="https://statsxente.com/MZ1/View/Images/diff_elo.png" alt="">';
                            }




                            txt += '</div>'

                            if (type === "regular_calendar_league") {
                                a.closest("td").nextElementSibling.insertAdjacentHTML("afterend", `<td>${txt}</td>`);
                            } else {
                                a.closest("td").nextElementSibling.insertAdjacentHTML("beforeend", txt)
                            }

                            //a.closest("td").nextElementSibling.insertAdjacentHTML("afterend", `<td>${txt}</td>`);
                            if (type === "cup_matches") {

                                a.closest("td").nextElementSibling.style.display = "flex"
                                a.closest("td").nextElementSibling.className = "stx-elo-change"
                            } else {



                            }
                        }
                    }



                    if (type === "cup_matches") {
                        const enlaces1 = document.querySelectorAll('a[href*="p=match"]');
                        const filtrados1 = Array.from(enlaces1).filter(a =>
                            !a.querySelector("img")
                        );
                        for (const id of filtrados1) {
                            if ((id.href.includes("mid")) && (id.closest("td").nextElementSibling.className !== "stx-elo-change")) {
                                id.closest("td").nextElementSibling.textContent = id.closest("td").nextElementSibling.textContent.trim();
                                id.closest("td").nextElementSibling.style.display = "flex"
                            }

                        }
                    }


                }
            });

        }
    }
    //Leagues page
    async function leagues() {
        leaguesHistory()
        calendarEloChange("regular")

        let tablesSearch = document.getElementsByClassName("nice_table")
        let clear = tablesSearch[0].previousElementSibling;
        let selectsDiv = clear.querySelectorAll('select');
        let selectKey = 0;
        if (selectsDiv.length > 1) {
            selectKey = 1;
        }
        let idLiga = selectsDiv[selectKey].value
        let typeKey
        let urlParams1 = new URLSearchParams(window.location.search);
        if (urlParams1.has('type')) {
            typeKey = urlParams1.get("type")
        } else {
            typeKey = "friendlyseries"
        }

        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_teams_stats_records.php?stx_u="+GM_getValue("stx_u","")+"&table=" + statsKeys[typeKey + "_" + window.sport] + "&idLiga=" + idLiga + "&categoria=" + cats_stats[typeKey],
            headers: {
                "Content-Type": "application/json"
            },
            onerror: function () {
                notifySnackBarError("Teams");
            },
            onload: function (response) {
                teams_stats = JSON.parse(response.responseText);
            },
        });



        let urlParams = new URLSearchParams(window.location.search);
        let initialValues = {};
        initialValues["senior"] = GM_getValue("league_default_senior");
        initialValues["world"] = GM_getValue("league_default_senior");
        initialValues["u23"] = GM_getValue("league_default_u23");
        initialValues["u21"] = GM_getValue("league_default_u21");
        initialValues["u18"] = GM_getValue("league_default_u18");
        initialValues["u23_world"] = GM_getValue("league_default_u23");
        initialValues["u21_world"] = GM_getValue("league_default_u21");
        initialValues["u18_world"] = GM_getValue("league_default_u18");

        let eloKeys = {};
        eloKeys["senior"] = "elo"
        eloKeys["world"] = "elo"
        eloKeys["u23"] = "elo23"
        eloKeys["u21"] = "elo21"
        eloKeys["u18"] = "elo18"
        eloKeys["u23_world"] = "elo23"
        eloKeys["u21_world"] = "elo21"
        eloKeys["u18_world"] = "elo18"

        let linkIds = ""
        let elems = document.getElementsByClassName("nice_table");
        let tabla = elems[0]


        tabla.style.overflowX = 'auto';
        //tabla.style.display='block'
        tabla.style.maxWidth = '100%'
        let thSegundo = tabla.querySelector("thead th:nth-child(2)");
        thSegundo.style.width = "250px";


        let values = new Map();
        values.set('valor23', 'U23 Value');
        values.set('valor21', 'U21 Value');
        values.set('valor18', 'U18 Value');
        values.set('salario', 'Salary');
        values.set('valorUPSenior', 'LM Value');
        values.set('valorUPSUB23', 'U23 LM Value');
        values.set('valorUPSUB21', 'U21 LM Value');
        values.set('valorUPSUB18', 'U18 LM Value');
        values.set('avgLMValue', 'Average LM Value');
        if (window.sport === "soccer") {
            values.set('valor11', 'TOP 11');
            values.set('valor11_23', 'U23 TOP 11');
            values.set('valor11_21', 'U21 TOP 11');
            values.set('valor11_18', 'U18 TOP 11');
        } else {
            values.set('valor11', 'TOP 21');
            values.set('valor11_23', 'U23 TOP 21');
            values.set('valor11_21', 'U21 TOP 21');
            values.set('valor11_18', 'U18 TOP 21');
        }

        values.set('noNac', 'Foreigners');
        values.set('elo', 'ELO Score');
        values.set('elo23', 'U23 ELO Score');
        values.set('elo21', 'U21 ELO Score');
        values.set('elo18', 'U18 ELO Score');
        values.set('numJugadores', 'Number of players');

        if (urlParams.get('type') === "senior") {
            values.set('leagues', 'Leagues');
            values.set('world_leagues_all', 'World Leagues');
            values.set('youth_leagues_all', 'Youth Leagues');
            values.set('world_youth_leagues_all', 'Youth World Leagues');
            values.set('federation_leagues', 'Federation Leagues');
        }


        if (urlParams.get('type') === "world") {
            values.set('leagues_all', 'Leagues');
            values.set('world_leagues', 'World Leagues');
            values.set('youth_leagues_all', 'Youth Leagues');
            values.set('world_youth_leagues_all', 'Youth World Leagues');
            values.set('federation_leagues', 'Federation Leagues');
        }


        if ((urlParams.get('type').includes("u")) && (!urlParams.get('type').includes("_"))) {
            let actual_cat = urlParams.get('type').toUpperCase();
            GM_setValue("actual_league_cat", actual_cat)
            values.set('leagues_all', 'Leagues');
            values.set('world_leagues_all', 'World Leagues');
            values.set('youth_leagues', actual_cat + ' Youth Leagues');
            values.set('world_youth_leagues_all', 'Youth World Leagues');
            values.set('federation_leagues', 'Federation Leagues');
        }


        if ((urlParams.get('type').includes("u")) && (urlParams.get('type').includes("_"))) {
            let actual_cat = urlParams.get('type').substring(0, 3).toUpperCase();
            GM_setValue("actual_league_cat", actual_cat)
            values.set('leagues_all', 'Leagues');
            values.set('world_leagues_all', 'World Leagues');
            values.set('youth_leagues_all', 'Youth Leagues');
            values.set('world_youth_leagues', actual_cat + ' Youth World Leagues');
            values.set('federation_leagues', 'Federation Leagues');
        }
        values.set('cup', 'Cups');
        values.set('cup_u23', 'U23 Cups');
        values.set('cup_u21', 'U21 Cups');
        values.set('cup_u18', 'U18 Cups');
        values.set('special_cup', 'Special Cups');
        values.set('transfer_value', 'Transfers Cost');
        values.set('transfer_value23', 'U23 Transfers Cost');
        values.set('transfer_value21', 'U21 Transfers Cost');

        values.set('elo_promedio', 'Average ELO');
        if (window.sport === "soccer") {
            //values.set('edadTop11', 'TOP 11 Age');
            values.set('idEquipo', 'Team ID');
        } else {
            //values.set('edadTop11', 'TOP 21 Age');
            values.set('idEquipo', 'Team ID');
        }

        values.set('tmvalueSenior', 'LM Transfers Cost');
        values.set('tmvalueSUB23', 'U23 LM Transfers Cost');
        values.set('tmvalueSUB21', 'U21 LM Transfers Cost');
        if (window.sport === "soccer") {
            values.set('edadTop11', 'TOP 11 Age');
            values.set('edadSUB23', 'U23 TOP 11 Age');
        } else {
            values.set('edadSenior', 'TOP 21 Age');
            values.set('edadSUB23', 'U23 TOP 21 Age');
        }

        if (window.sport === "soccer") {
            values.set('salario11', 'TOP 11 Salary');
            values.set('salario11_23', 'U23 TOP 11 Salary');
            values.set('salario11_21', 'U21 TOP 11 Salary');
            values.set('edadSUB21', 'U21 TOP 11 Age');
            values.set('edadSUB18', 'U18 TOP 11 Age');
        } else {
            values.set('salario11', 'TOP 21 Salary');
            values.set('salario11_23', 'U23 TOP 21 Salary');
            values.set('salario11_21', 'U21 TOP 21 Salary');
            values.set('edadSUB21', 'U21 TOP 21 Age');
            values.set('edadSUB18', 'U18 TOP 21 Age');
        }
        values.set('edad', 'Age');
        values.set('edadUPSenior', 'LM Age');
        values.set('edadUPSUB23', 'U23 LM Age');
        values.set('edadUPSUB21', 'U21 LM Age');
        values.set('edadUPSUB18', 'U18 LM Age');
        values.set('retiring', 'Retiring Players');
        values.set('loyal', 'Loyal Players');

        let contenidoNuevo = '<div id=testClick style="margin: 0 auto;">';


        getNativeTableStyles();

        let idProgress = "noProgress";
        if (urlParams.get('type') === "senior") {
            idProgress = "divProgress"
        }


        let widthTable = "1.5em"
        ///MENU TABLE
        contenidoNuevo += "<table id=showMenu style='width:95%; margin: 0 auto;'><thead style='margin: 0 auto; background-color:" + GM_getValue("bg_native") + "; color:" + GM_getValue("color_native") + ";'><tr>";
        contenidoNuevo += '<th style="text-align:center; margin: 0 auto; padding:4px;">Stats</th>'
        contenidoNuevo += '<th  style="text-align:center; margin: 0 auto; padding:4px;">Graph</th>';
        contenidoNuevo += "<th style='text-align:center; margin: 0 auto; padding:4px;'>History</th>";
        contenidoNuevo += "<th style='text-align:center; margin: 0 auto; padding:4px;'>Positions</th>";
        contenidoNuevo += "<th style='text-align:center; margin: 0 auto; padding:4px;'>Campus</th>";
        contenidoNuevo += "<th style='text-align:center; margin: 0 auto; padding:4px;'>Top Players</th></tr></thead>";

        contenidoNuevo += "<tr>";
        contenidoNuevo += "<td style='margin: 0 auto; text-align:center; padding:4px; max-width: " + widthTable + "; width:" + widthTable + ";'><img alt='' id='detailDivision' style='cursor:pointer;' src=https://statsxente.com/MZ1/View/Images/detail.png width=25 height=25/></td>";
        contenidoNuevo += "<td style='margin: 0 auto; text-align:center; padding:4px; max-width:" + widthTable + ";  width:" + widthTable + ";'><img alt='' id='graphDivision' style='cursor:pointer;' src=https://statsxente.com/MZ1/View/Images/report.png width=31 height=25/></td>";
        if (idProgress === "noProgress") {
            contenidoNuevo += "<td style='margin: 0 auto; text-align:center; padding:4px; max-width: " + widthTable + ";  width: " + widthTable + ";'><img alt='' id='" + idProgress + "' style='cursor:pointer;' src=https://statsxente.com/MZ1/View/Images/graph_disabled.png width=25 height=25/></td>";
        } else {
            contenidoNuevo += "<td style='margin: 0 auto; text-align:center; padding:4px; max-width: " + widthTable + ";  width: " + widthTable + ";'><img alt='' id='" + idProgress + "' style='cursor:pointer;' src=https://statsxente.com/MZ1/View/Images/graph.png width=25 height=25/></td>";
        }
        contenidoNuevo += "<td style='margin: 0 auto; text-align:center; padding:4px; max-width: " + widthTable + ";  width: " + widthTable + ";'><img alt='' id='positionsDivision' style='cursor:pointer;' src=https://statsxente.com/MZ1/View/Images/shuffle.png width=25 height=25/></td>";
        contenidoNuevo += "<td style='margin: 0 auto; text-align:center; padding:4px; max-width: " + widthTable + ";  width: " + widthTable + ";'><img alt='' id='tcDistrib' style='cursor:pointer;' src=https://statsxente.com/MZ1/View/Images/cone.png width=25 height=25/></td>";
        contenidoNuevo += "<td style='margin: 0 auto; text-align:center; padding:4px; max-width: " + widthTable + ";  width: " + widthTable + ";'><img alt='' id='topPlayersDivision' style='cursor:pointer;' src=https://statsxente.com/MZ1/View/Images/top-10.png width=25 height=25/></td>";
        contenidoNuevo += "</tr>";

        let styleTable = " style='width:95%; margin: 0 auto; display:none;'";
        let styleIcon = ""
        let styleSep = "style='padding-top:5px;'";

        if (GM_getValue("show_league_selects") === true) {
            styleTable = " style='width:95%; margin: 0 auto;'";
            styleIcon = " active"
            styleSep = " style='display:none;'";
        }


        contenidoNuevo += "<tr><td></td><td></td><td colspan='2'>";
        contenidoNuevo += '<div id="moreInfo" class="expandable-icon' + styleIcon + '" style="margin: 0 auto; cursor:pointer; background-color:' + GM_getValue("bg_native") + ';"><div id="line1" class="line"></div><div  id="line2" class="line"></div></div></center>';
        contenidoNuevo += "</td><td></td><td></td></tr>";
        contenidoNuevo += "<tr><td colspan='5' id='separatorTd'" + styleSep + "></td></tr>";
        contenidoNuevo += "</table></center>";
        contenidoNuevo += '<table id=show3' + styleTable + '><tr><td><label>';

        if ((urlParams.get('type') === 'senior') || (urlParams.get('type') === 'world')) {
            if ("valor" === initialValues[urlParams.get('type')]) {
                contenidoNuevo += '<input class="statsxente" type="checkbox" checked id="valor" value="Value">Value</label></td>';
            } else {
                contenidoNuevo += '<input class="statsxente" type="checkbox" id="valor" value="Value">Value</label></td>';
            }
        } else {
            contenidoNuevo += '<input class="statsxente" type="checkbox" id="valor" value="Value">Value</label></td>';
        }

        values.forEach(function (valor, clave) {

            if (clave === "valorUPSenior") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "valor11") {
                contenidoNuevo += "</tr><tr>";
            }
            if (clave === "elo") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "leagues") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "leagues_all") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "cup") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "transfer_value") {
                contenidoNuevo += "</tr><tr>";
            }


            if (clave === "tmvalueSenior") {
                contenidoNuevo += "</tr><tr>";
            }
            if (clave === "tmvalueSenior") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "salario11") {
                contenidoNuevo += "</tr><tr>";
            }


            if (clave === "edad") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "retiring") {
                contenidoNuevo += "</tr><tr>";
            }


            if (clave === initialValues[urlParams.get('type')]) {
                contenidoNuevo += '<td><label><input class="statsxente" type="checkbox" checked value="' + valor + '" id="' + clave + '">' + valor + '</label></td>';
            } else {
                contenidoNuevo += '<td><label><input class="statsxente" type="checkbox" value="' + valor + '" id="' + clave + '">' + valor + '</label></td>';
            }
        });

        let cats_elo = {}
        cats_elo["senior"] = "SENIOR";
        cats_elo["world"] = "SENIOR";
        cats_elo["u23"] = "U23";
        cats_elo["u21"] = "U21";
        cats_elo["u18"] = "U18";
        cats_elo["u23_world"] = "U23";
        cats_elo["u21_world"] = "U21";
        cats_elo["u18_world"] = "U18";

        //RELLENO EN BLANCO TABLA
        contenidoNuevo += "<td></td><td></td><td></td>";
        //contenidoNuevo += "<td></td>";


        let cats_temp = ["SENIOR", "U23", "U21", "U18"];
        contenidoNuevo += "</tr>"
        contenidoNuevo += "<tr style='margin: 0 auto; text-align: center;'>"
        contenidoNuevo += '<td colspan="2"><label><input class="statsxente" type="checkbox" value="ELOCompare" id="ELOCompare">ELO Compare</label></td>';
        contenidoNuevo += '<td colspan="1"></td>';
        contenidoNuevo += '<td colspan="2"><label><input class="statsxente" type="checkbox" value="TeamStats" id="TeamStats">Team Stats</label></td>';
        contenidoNuevo += "</tr>"
        contenidoNuevo += '<tr style="margin: 0 auto; text-align: center; display:none;" id="trELOCompare"><td colspan="5">Category: '
        contenidoNuevo += '<select id="catSelect" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; border-color: white; color: ' + GM_getValue("color_native")
        contenidoNuevo += '; font-family: Roboto; font-weight: bold; font-size: revert;">'
        for (let i = 0; i < cats_temp.length; i++) {
            let tmp = ""
            if (cats_elo[urlParams.get('type')] === cats_temp[i]) {
                tmp = "selected"
            }
            contenidoNuevo += "<option value='" + cats_temp[i] + "' " + tmp + ">" + cats_temp[i] + "</option>"
        }
        contenidoNuevo += '</select>  <button class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="eloCompareButton"><i class="bi bi-graph-up" style="font-style:normal;"> ELO Compare</i></button></td></tr>'

        //Team Stats data
        contenidoNuevo += '<tr style="margin: 0 auto; text-align: center; display:none;" id="trTeamStats"><td colspan="5">Stats: '
        contenidoNuevo += '<select id="statsSelect" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; border-color: white; color: ' + GM_getValue("color_native")
        contenidoNuevo += '; font-family: Roboto; font-weight: bold; font-size: revert;">'
        contenidoNuevo += GM_getValue("statsTeamsSelect_" + window.sport)

        contenidoNuevo += '</select>'
        contenidoNuevo += "</table></center>"
        contenidoNuevo += "</div></br>";
        values.set('valor', 'Value');
        let color = GM_getValue("bg_native")
        let darkerColor = darkenColor(color, 25);
        document.styleSheets[0].insertRule(
            '.btn-save:hover { background-color: ' + darkerColor + ' !important; }',
            document.styleSheets[0].cssRules.length
        );

        elems = document.getElementsByClassName("nice_table");
        tabla = elems[0]
        tabla.insertAdjacentHTML('beforebegin', contenidoNuevo);


        /*let clase = "loader-" + window.sport
        let loader =
            "<div id='hp_loader_loyals' style='width:50%; margin:0 auto; text-align:center;'>" +
            "<div style='text-align:center;'><b>Loading loyal and retiring players...</b></div>" +
            "<div id='loader' class='" + clase + "' style='height:15px'></div>" +
            "</div>";
        tabla.insertAdjacentHTML(
            'afterend',loader
        );*/





        //Team Stats

        document.getElementById("TeamStats").addEventListener('click', function () {

            let checkboxes = document.querySelectorAll('.statsxente');
            checkboxes.forEach(function (checkbox) {
                if (checkbox.id !== "TeamStats") {
                    checkbox.checked = false;
                }
            });

            if (document.getElementById("trTeamStats").style.display === "none") {
                document.getElementById("trTeamStats").style.display = "table-row";
                document.getElementById("trELOCompare").style.display = "none";
            } else {
                document.getElementById("trTeamStats").style.display = "none";
            }

        });


        document.getElementById("statsSelect").addEventListener('change', function () {

            let elems = document.getElementsByClassName("nice_table");
            let tabla = elems[0]
            let filas = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");

            for (let i = 0; i < filas.length; i++) {
                if (checkClassNameExists(filas[i], searchClassName)) {
                    let celda = filas[i].cells[1];
                    let team_data = extractTeamData(celda.getElementsByTagName("a"));
                    let id = team_data[0]
                    let celdas = filas[i].getElementsByTagName("td");
                    let ultimaCelda = celdas[celdas.length - 2];
                    let selects = document.getElementsByTagName('select');
                    let index_select = 1;
                    if (selects[index_select] === undefined) {
                        index_select = 0;
                    }
                    let valor = 0
                    if (teams_stats[id] === undefined) {
                        valor = -1
                    } else {

                        let parsedValue = evaluarExpresion(document.getElementById("statsSelect").value, teams_stats[id])
                        valor = new Intl.NumberFormat(window.userLocal).format(Number.parseFloat(parsedValue).toFixed(2))
                        if (document.getElementById("statsSelect").value === "pos/numPartidos") {
                            const minutos = Math.floor(parsedValue / 60);
                            const restoSegundos = parsedValue % 60;
                            valor = `${String(minutos).padStart(2, '0')}:${String(restoSegundos).padStart(2, '0')}`;
                        }

                    }

                    ultimaCelda.innerHTML = valor;
                }
            }




            let thead = tabla.querySelector('thead');
            let tr = thead.querySelectorAll('tr');
            let td = tr[0].querySelectorAll('th');
            let select = document.getElementById("statsSelect");
            td[td.length - 2].textContent = select.options[select.selectedIndex].text



        });




        document.getElementById("eloCompareButton").style.padding = "5px 3px";
        document.getElementById("eloCompareButton").style.width = "9em";

        document.getElementById("eloCompareButton").addEventListener('click', function () {
            let elems = document.getElementsByClassName("nice_table");
            let tabla = elems[0]
            let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=elo_compare&lang=" + window.lang + "&category=" + document.getElementById("catSelect").value + "&sport=" + window.sport
            let cont = 0
            for (let i = 0; i < tabla.rows.length; i++) {
                let fila = tabla.rows[i];
                if (fila.cells.length > 1) {
                    let checkboxes = fila.cells[1].querySelectorAll("input[type='checkbox']");
                    checkboxes.forEach(function (checkbox) {
                        if (checkbox.checked) {
                            if (cont < 5) {
                                link += "&team_name" + cont + "=" + encodeURIComponent(checkbox.value) + "&team_id" + cont + "=" + checkbox.id
                                cont++;
                            }
                        }
                    });
                }
            }
            openWindow(link, 0.95, 1.25);
        });
        document.getElementById("ELOCompare").addEventListener('click', function () {
            let checkboxes = document.querySelectorAll('.statsxente');
            checkboxes.forEach(function (checkbox) {
                if (checkbox.id !== "ELOCompare") {
                    checkbox.checked = false;
                }
            });
            if (!document.getElementById("eloCompareCol")) {
                let elems = document.getElementsByClassName("nice_table");
                let tabla = elems[0]
                for (let fila of tabla.rows) {
                    const nuevaCelda = fila.rowIndex === 0 ? document.createElement('th') : document.createElement('td');
                    if (fila.rowIndex > 0) {
                        let team_data = extractTeamData(fila.cells[1].getElementsByTagName('a'))
                        nuevaCelda.innerHTML = '<input class="statsxente1" type="checkbox" value="' + team_data[1] + '" id="' + team_data[0] + '">';
                    }

                    fila.insertBefore(nuevaCelda, fila.cells[1]);
                    if (fila.rowIndex === 0) {
                        fila.cells[1].id = "eloCompareCol"
                        fila.cells[2].style.width = "175px"
                    }
                }
            } else {
                let elems = document.getElementsByClassName("nice_table");
                let table = elems[0]
                let th = document.getElementById("eloCompareCol");
                let columnIndex = th.cellIndex;
                for (let i = 0; i < table.rows.length; i++) {
                    let row = table.rows[i];
                    let cell = row.cells[columnIndex];
                    if (cell.style.display === 'none') {
                        cell.style.display = '';
                        th.style.fontWeight = 'normal';
                    } else {
                        cell.style.display = 'none';
                        th.style.fontWeight = 'bold';
                    }
                }
            }

            if (document.getElementById("trELOCompare").style.display === "none") {
                document.getElementById("trELOCompare").style.display = "table-row";
                document.getElementById("trTeamStats").style.display = "none";

            } else {
                document.getElementById("trELOCompare").style.display = "none";
            }

        });

        if (GM_getValue("show_league_selects") === true) {
            document.getElementById("line2").style.transform = 'rotateZ(0deg)';
            document.getElementById("line1").style.transform = 'rotateZ(180deg)';
            document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
        }

        values.forEach(function (valor, clave) {
            let elemento = document.getElementById(clave);
            elemento.addEventListener('click', handleClick);
        });

        let nuevaCeldaEncabezado = document.createElement("th");
        nuevaCeldaEncabezado.textContent = values.get(initialValues[urlParams.get('type')]);
        nuevaCeldaEncabezado.style.textAlign = 'center';
        nuevaCeldaEncabezado.style.maxWidth = '6.5em';
        nuevaCeldaEncabezado.style.width = '6.5em';
        nuevaCeldaEncabezado.style.whiteSpace = 'nowrap';
        nuevaCeldaEncabezado.style.overflow = 'hidden';
        nuevaCeldaEncabezado.style.textOverflow = 'ellipsis';
        document.getElementsByClassName("seriesHeader")[0].appendChild(nuevaCeldaEncabezado);

        nuevaCeldaEncabezado = document.createElement("th");
        nuevaCeldaEncabezado.textContent = "Stats Xente";
        nuevaCeldaEncabezado.style.textAlign = 'center';
        document.getElementsByClassName("seriesHeader")[0].appendChild(nuevaCeldaEncabezado);


        if (tabla.getElementsByTagName("tbody")[0].innerHTML.includes("mazyar")) {
            searchClassName = "responsive-hide"
        }
        let team_ids_ret=[]
        let tc_distrib_ids=""
        let tc_distrib_names=""
        let contIds = 0
        let filasDatos = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");
        for (let i = 0; i < filasDatos.length; i++) {
            if (checkClassNameExists(tabla.rows[i + 1], searchClassName)) {
                let celda = tabla.rows[i + 1].cells[1];
                let team_data = extractTeamData(celda.getElementsByTagName("a"));
                let id = team_data[0]
                team_ids_ret.push(id)
                let equipo = team_data[1]
                linkIds += "&idEquipo" + contIds + "=" + id
                tc_distrib_names += equipo + ",";
                tc_distrib_ids += id + ",";
                contIds++
                celda.innerHTML += "<input type='hidden' id='team_" + id + "' value='" + equipo + "'/>"
            }

        }
        let cat = cats[urlParams.get('type')]
        let enlace = document.getElementById('league_tab_schedule');
        let href = enlace.href;
        let url = new URL(href);
        let league_id = url.searchParams.get('sid');



        ///DIV PROGRESS
        setTimeout(function () {


            if (idProgress !== "noProgress") {
                (function (currentId, currentLSport, lang) {
                    document.getElementById("divProgress").addEventListener('click', function () {

                        let link = "https://statsxente.com/MZ1/Graficos/graficoProgresoDivision.php?idLiga=" + currentId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency") + "&deporte=" + currentLSport;
                        openWindow(link, 0.95, 1.25);
                    });
                })(league_id, window.lsport, window.lang);

            }


            (function () {
                document.getElementById("moreInfo").addEventListener('click', function () {
                    document.getElementById("moreInfo").classList.toggle('active');

                    if (document.getElementById("moreInfo").classList.contains("active")) {
                        document.getElementById("line2").style.transform = 'rotateZ(0deg)';
                        document.getElementById("line1").style.transform = 'rotateZ(180deg)';
                        document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
                        $('#separatorTd').fadeOut(1);
                        document.getElementById("separatorTd").style.paddingTop = "5px";
                        $('#show3').fadeIn('slow');
                    } else {
                        document.getElementById("line2").style.transform = 'rotateZ(45deg)';
                        document.getElementById("line1").style.transform = 'rotateZ(-45deg)';
                        document.getElementById("moreInfo").style.transform = 'rotateZ(45deg)';
                        $('#separatorTd').fadeIn(1);
                        $('#show3').fadeOut('slow');
                    }



                });
            })();

            (function (currentId, currentLSport, lang, currentCat) {
                document.getElementById("detailDivision").addEventListener('click', function () {
                    let url_ = "https://statsxente.com/MZ1/Functions/lecturaStatsDivisionesHistorico2.0.php"
                    if (window.sport === "hockey") {
                        url_ = "https://statsxente.com/MZ1/Functions/lecturaStatsDivisionesHockeyHistorico.php"
                    }

                    let link = url_ + "?tamper=yes&modal=yes&idLiga=" + currentId + "&idioma=" + lang + "&categoria=" + currentCat + "&season=75&season_actual=75";
                    openWindow(link, 0.95, 1.25);
                });
            })(league_id, window.lsport, window.lang, cat);

            (function (currentId, sport, lang) {
                document.getElementById("topPlayersDivision").addEventListener('click', function () {
                    let url_ = "https://statsxente.com/MZ1/Functions/tamper_top_players_division.php"
                    if (window.sport === "hockey") {
                        url_ = "https://statsxente.com/MZ1/Functions/tamper_top_players_division_hockey.php"
                    }
                    let link = url_ + "?league_id=" + currentId + "&sport=" + sport + "&category=" + cat + "&idioma=" + lang;
                    openWindow(link, 0.95, 1.25);
                });
            })(league_id, window.sport, window.lang, cat);

            (function (currentId, sport, lang) {
                document.getElementById("positionsDivision").addEventListener('click', function () {
                    let url_ = "https://statsxente.com/MZ1/Graficos/positionsGraph.php"
                    let link = url_ + "?league_id=" + currentId + "&sport=" + sport + "&type=" + cat + "&l=" + lang;
                    openWindow(link, 0.95, 0.85);
                });
            })(league_id, window.sport, window.lang, cat);


            (function (currentId, sport, lang) {
                document.getElementById("tcDistrib").addEventListener('click', function () {
                    tc_distrib_ids = tc_distrib_ids.replace(/,$/, "");
                    tc_distrib_names = tc_distrib_names.replace(/,$/, "");
                    let url_ = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=tc_distrib"
                    let link = url_ + "&sport=" + sport + "&type=" + cat + "&l="
                        + lang+"&ids="+encodeURIComponent(tc_distrib_ids)+"&names="+encodeURIComponent(tc_distrib_names)+"&ajax=yes"
                    openWindow(link, 0.95, 0.85);
                });
            })(league_id, window.sport, window.lang, cat);



            (function (currentId, currentLSport, lang, currentCat) {
                document.getElementById("graphDivision").addEventListener('click', function () {
                    let url_sport = ""
                    if (window.sport === "hockey") {
                        url_sport = "Hockey"
                    }
                    let link = "https://statsxente.com/MZ1/View/filtroGraficoLinealDivisiones" + url_sport + ".php?tamper=yes&idLiga=" + currentId + "&idioma=" + lang + "&categoria=" + currentCat + "&season=75&season_actual=75&modal=yes&valor=nota";
                    openWindow(link, 0.95, 1.25);
                });
            })(league_id, window.lsport, window.lang, cat);


        }, 200);


        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_teams.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + linkIds,
            headers: {
                "Content-Type": "application/json"
            },
            onload: function (response) {
                let cat = window.cats[urlParams.get('type')]
                let jsonResponse = JSON.parse(response.responseText);
                teams_data = jsonResponse;
                let divELO = 0;
                let filasDatos = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");
                for (let i = 0; i < filasDatos.length; i++) {
                    if (checkClassNameExists(filasDatos[i], searchClassName)) {
                        let celda = filasDatos[i].cells[1];
                        let team_data = extractTeamData(celda.getElementsByTagName("a"));
                        let id = team_data[0]
                        let equipo = team_data[1]

                        divELO += parseFloat(jsonResponse[id][eloKeys[urlParams.get('type')]])

                        let nuevaColumna = document.createElement("td");
                        let valor = 0;
                        if (jsonResponse[id] && jsonResponse[id][initialValues[urlParams.get('type')]] !== undefined) {
                            valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[id][initialValues[urlParams.get('type')]]))
                        }
                        nuevaColumna.innerHTML = valor
                        nuevaColumna.style.textAlign = 'center';
                        filasDatos[i].appendChild(nuevaColumna);

                        let eloType = 1

                        if (window.sport === "soccer") { eloType = 2 }
                        if (cat.includes("SUB")) { eloType = 3 }


                        let flagSenior = 0, flagSub23 = 0, flagSub21 = 0, flagSub18 = 0;
                        if (jsonResponse[id]["elo"] > 0) { flagSenior = 1 }
                        if (jsonResponse[id]["elo23"] > 0) { flagSub23 = 1 }
                        if (jsonResponse[id]["elo21"] > 0) { flagSub21 = 1 }
                        if (jsonResponse[id]["elo18"] > 0) { flagSub18 = 1 }

                        let buttonDisplay = "display:block;";
                        nuevaColumna = document.createElement("td");
                        nuevaColumna.style.margin = '0 auto';
                        nuevaColumna.style.textAlign = 'center';

                        let iner = ""
                        let spanButtonDisplay = "flex";
                        if (GM_getValue("collapseLeagueButtons")) {

                            iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/main_icon.png'
                                 width='${GM_getValue("league_image_size")}px'
                                  height='${GM_getValue("league_image_size")}px'
                                  id='but_tog${id}'
                                  style='cursor:pointer;'/>`;
                            spanButtonDisplay = "none";
                        }

                        iner += `<span id='extraButs${id}' style='gap: 2px; display:${spanButtonDisplay};'>`;

                        iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/detail.png'
  width='${GM_getValue("league_image_size")}px'
  height='${GM_getValue("league_image_size")}px'
  id='but${id}'
  style='cursor:pointer;'/>`;
                        if (GM_getValue("league_graph_button") === "checked") {
                            iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/graph.png'
      width='${GM_getValue("league_image_size")}px'
      height='${GM_getValue("league_image_size")}px'
      id='but1${id}' style='cursor:pointer;'/>`;
                        }

                        if (GM_getValue("league_report_button") === "checked") {
                            iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/report.png'
      width='${GM_getValue("league_image_size")}px'
      height='${GM_getValue("league_image_size")}px'
      id='but2${id}' style='cursor:pointer;'/>`;
                        }

                        if (GM_getValue("league_calendar_button") === "checked") {
                            iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/calendar.png'
      width='${GM_getValue("league_image_size")}px'
      height='${GM_getValue("league_image_size")}px'
      id='but3${id}' style='cursor:pointer;'/>`;
                        }

                        iner += `</span>`;

                        cat = cats[urlParams.get('type')];
                        nuevaColumna.innerHTML = iner;


                        filasDatos[i].appendChild(nuevaColumna);
                        nuevaColumna = document.createElement("td");
                        if (GM_getValue("collapseLeagueButtons")) {
                            document.querySelector(`#but_tog${id}`).addEventListener('click', function (e) {
                                e.stopPropagation();
                                const extra = document.querySelector(`#extraButs${id}`);
                                const isOpen = extra.style.display !== 'none';
                                document.querySelectorAll('[id^="extraButs"]').forEach(el => el.style.display = 'none');
                                extra.style.display = isOpen ? 'none' : 'flex';
                            });
                        }



                        (function (currentId, currentLSport, lang) {
                            document.getElementById("but1" + currentId)?.addEventListener('click', function () {
                                let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=team_progress&idEquipo=" + currentId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency") + "&deporte=" + currentLSport;
                                openWindow(link, 0.95, 1.25);
                            });
                        })(id, window.lsport, window.lang);

                        (function (currentId, currentLSport, lang) {
                            document.getElementById("but2" + currentId)?.addEventListener('click', function () {
                                let src = "filtroGraficoEquiposHistoricoHockey";
                                if (currentLSport === "F") {
                                    src = "filtroGraficoLinealEquiposHistorico";
                                }
                                let link = "https://statsxente.com/MZ1/View/" + src + ".php?tamper=yes&categoria=" + cat + "&idEquipo=" + currentId + "&idioma=" + lang + "&modal=yes&valor=nota&season=75&season_actual=75&equipo=-"
                                openWindow(link, 0.95, 1.25);
                            });
                        })(id, window.lsport, window.lang, cat);

                        (function (currentId, currentEquipo, currentCat, currentSport, lang) {
                            document.getElementById("but" + currentId)?.addEventListener('click', function () {

                                let link = "https://statsxente.com/MZ1/View/filtroStatsEquiposHistorico.php?tamper=no&idEquipo=" + currentId + "&idioma=" + lang + "&modal=yes&deporte=" + currentSport + "&season=77&season_actual=77&categoria=" + currentCat + "&equipo=" + currentEquipo + "&cerrar=no";
                                openWindow(link, 0.95, 1.25);
                            });
                        })(id, equipo, cat, window.sport, window.lang);

                        (function (currentId, type, currentCat, currentSport, lang, flagS, flagS23, flagS21, flagS18) {
                            document.getElementById("but3" + currentId)?.addEventListener('click', function () {
                                let link = "https://statsxente.com/MZ1/Graficos/graficoRachaEquipoELO.php?tamper=yes&team_id=" + currentId + "&idioma=" + lang + "&deporte=" + currentSport + "&type=" + type + "&cat=" + currentCat + "&flagSenior=" +
                                    flagS + "&flagSub23=" + flagS23 + "&flagSub21=" + flagS21 + "&flagSub18=" + flagS18;
                                openWindow(link, 0.95, 1.25);
                            });
                        })(id, eloType, cats_elo[urlParams.get('type')], window.sport, window.lang, flagSenior, flagSub23, flagSub21, flagSub18);

                    }

                }
                let headers = document.querySelectorAll('div.baz.bazCenter div.win_bg h1.win_title');
                headers[0].innerHTML += "<b> | ELO: " + Intl.NumberFormat(window.userLocal).format(Math.round(divELO)) + " |</b>"
                let thead = document.getElementsByClassName("seriesHeader")[0]
                let ths = thead.querySelectorAll("th");
                ths.forEach(function (th, index) {
                    th.addEventListener("click", function () {
                        if (index === 1) {
                            ordenarTablaText(index, true, "nice_table", true);
                        } else {
                            ordenarTabla(index, true, "nice_table", true);
                        }

                    });
                });

                Promise.all(team_ids_ret.map(teamId => fetchTeamLoyalAndRetiring(teamId))) .then(results => {
                    if(document.getElementById("hp_loader_loyals"))document.getElementById("hp_loader_loyals").remove()
                }).catch(err => {
                    if(document.getElementById("hp_loader_loyals"))document.getElementById("hp_loader_loyals").remove()
                });



            }
        });




    }
    //Clash leagues page
    function clashLeagues() {

        document.getElementById("division-select").addEventListener('change', function () {
            setTimeout(function () {
                clashLeagues();
            }, 2000);
        });


        document.getElementById("season-select").addEventListener('change', function () {
            setTimeout(function () {
                clashLeagues();
            }, 2000);
        });




        let elems = document.getElementsByClassName("nice_table");
        let tabla = elems[0]
        let thSegundo = tabla.querySelector("thead th:nth-child(2)");
        thSegundo.style.width = "250px";
        let values = new Map();
        values.set('valueLM', 'LM Value');
        values.set('elo', 'ELO Score');
        values.set('teams_count', 'Number of teams');
        values.set('table_index', 'Rank Position');

        let contenidoNuevo = '<div id=testClick style="margin: 0 auto; text-align:center;">'
        getNativeTableStyles();

        ///MENU TABLE
        contenidoNuevo += "<table id=showMenu style='margin: 0 auto; text-align:center;'><thead style='background-color:" + GM_getValue("bg_native") + "; color:" + GM_getValue("color_native") + ";'><tr>";
        contenidoNuevo += '<th style="padding:4px; margin: 0 auto; text-align:center;" colspan="3">Values</th></tr></thead>';
        contenidoNuevo += "<tr>";
        contenidoNuevo += "</tr></table>";
        contenidoNuevo += '<table id=show3 style="margin: 0 auto; text-align:center;"><tr><td><label>';
        contenidoNuevo += '<input class="statsxente" type="checkbox" checked id="value" value="Value">Value</label></td>';


        values.forEach(function (valor, clave) {
            contenidoNuevo += '<td><label><input class="statsxente" type="checkbox" value="' + valor + '" id="' + clave + '">' + valor + '</label></td>';
        });
        contenidoNuevo += "</tr></table>"
        contenidoNuevo += "</div></br>";

        values.set('value', 'Value');
        elems = document.getElementsByClassName("nice_table");
        tabla = elems[0]
        tabla.insertAdjacentHTML('beforebegin', contenidoNuevo);



        values.forEach(function (valor, clave) {

            let elemento = document.getElementById(clave);
            elemento.addEventListener('click', handleClickClash);

        });
        let nuevaCeldaEncabezado = document.createElement("th");
        nuevaCeldaEncabezado.textContent = "Value";
        nuevaCeldaEncabezado.style.textAlign = 'center';

        document.getElementsByClassName("nice_table")[0].querySelector('thead').querySelector('tr').appendChild(nuevaCeldaEncabezado);

        nuevaCeldaEncabezado = document.createElement("th");
        nuevaCeldaEncabezado.textContent = "Stats Xente";
        nuevaCeldaEncabezado.style.textAlign = 'center';
        document.getElementsByClassName("nice_table")[0].querySelector('thead').querySelector('tr').appendChild(nuevaCeldaEncabezado);


        let contIds = 0
        let linkIds = ""
        let filasDatos = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");
        for (let i = 0; i < filasDatos.length; i++) {
            let celda = tabla.rows[i + 1].cells[1];
            let imagen = celda.querySelector('img');
            let url = new URL(imagen.src);
            let id = url.searchParams.get('fid');
            linkIds += "&id" + contIds + "=" + id
            contIds++
        }

        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_federations.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + linkIds,
            headers: {
                "Content-Type": "application/json"
            },
            onload: function (response) {
                let jsonResponse = JSON.parse(response.responseText);
                teams_data = jsonResponse;
                let filasDatos = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");
                for (let i = 0; i < filasDatos.length; i++) {
                    let celda = tabla.rows[i + 1].cells[1];
                    let imagen = celda.querySelector('img');
                    let url = new URL(imagen.src);
                    let id = url.searchParams.get('fid');
                    let nuevaColumna = document.createElement("td");
                    let valor = 0

                    valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[id]["value"]))
                    nuevaColumna.innerHTML = valor
                    nuevaColumna.style.textAlign = 'center';
                    filasDatos[i].appendChild(nuevaColumna);


                    nuevaColumna = document.createElement("td");
                    nuevaColumna.style.margin = '0 auto';
                    nuevaColumna.style.textAlign = 'center';
                    nuevaColumna.innerHTML = "<img alt='' src='https://statsxente.com/MZ1/View/Images/detail.png' width='20px' height='20px' id='but" + id + "' style='cursor:pointer;'/>"
                    filasDatos[i].appendChild(nuevaColumna);


                    (function (currentId, currentSport, lang) {
                        document.getElementById("but" + currentId).addEventListener('click', function () {

                            let link = "https://statsxente.com/MZ1/Functions/loadClashFederationDetail.php?tamper=yes&idioma=" +
                                lang + "&modal_to_close=myModal&divisa=" + GM_getValue("currency") + "&fid=" + currentId + "&sport=" + currentSport + "&modal=yes";
                            openWindow(link, 0.95, 1.25);
                        });
                    })(id, window.sport, window.lang);

                }
            }
        });

        let thead = document.getElementsByClassName("nice_table")[0].querySelector('thead')
        let ths = thead.querySelectorAll("th");
        ths.forEach(function (th, index) {
            th.addEventListener("click", function () {
                ordenarTabla(index, true, "nice_table", true);
            });
        });
    }
    //Cups and FL's page
    async function friendlyCupsAndLeagues() {
        calendarEloChange("regular")
        let urlParams = new URLSearchParams(window.location.search);
        let age_restriction
        let idComp = "null"
        let link = "https://www.managerzone.com" + document.getElementById("ui-id-1").getAttribute('href')
        if (urlParams.get('fsid')) {
            fl_data = await fetchExistsFL(urlParams.get('fsid'))
            idComp = fl_data['id']
            age_restriction = await fetchAgeRestriction(link);
        } else {
            age_restriction = await fetchCupAgeRestriction(link);
        }


        if (idComp !== "null") {
            let urlParams1 = new URLSearchParams(window.location.search);
            let typeKey
            if (urlParams1.has('type')) {
                typeKey = urlParams1.get("type")
            } else {
                typeKey = "friendlyseries"
            }

            GM_xmlhttpRequest({
                method: "GET",
                url: "https://statsxente.com/MZ1/Functions/tamper_teams_stats_records.php?stx_u="+GM_getValue("stx_u","")+"&table=" + statsKeys[typeKey + "_" + window.sport] + "&idLiga=" + idComp + "&categoria=" + cats_stats[typeKey],
                headers: {
                    "Content-Type": "application/json"
                },
                onload: function (response) {
                    teams_stats = JSON.parse(response.responseText);
                },
            });
        }




        let detected_cat = "senior"
        if (age_restriction !== "none") {


            switch (age_restriction) {
                case "U23":
                    detected_cat = "u23"
                    break;
                case "U21":
                    detected_cat = "u21"
                    break;
                case "U18":
                    detected_cat = "u18"
                    break;
            }

        }



        let initialValues = {};
        initialValues["senior"] = GM_getValue("league_default_senior");
        initialValues["world"] = GM_getValue("league_default_senior");
        initialValues["u23"] = GM_getValue("league_default_u23");
        initialValues["u21"] = GM_getValue("league_default_u21");
        initialValues["u18"] = GM_getValue("league_default_u18");
        initialValues["u23_world"] = GM_getValue("league_default_u23");
        initialValues["u21_world"] = GM_getValue("league_default_u21");
        initialValues["u18_world"] = GM_getValue("league_default_u18");

        let linkIds = ""
        let elems = document.getElementsByClassName("nice_table");
        let tabla = elems[0]
        getDeviceFormat()
        if (window.stx_device !== "computer") {
            tabla.style.overflowX = 'auto';
            tabla.style.display = 'block'
            tabla.style.maxWidth = '100%'
        }
        let thSegundo = tabla.querySelector("thead th:nth-child(2)");
        thSegundo.style.width = "250px";


        let values = new Map();
        values.set('valor23', 'U23 Value');
        values.set('valor21', 'U21 Value');
        values.set('valor18', 'U18 Value');
        values.set('salario', 'Salary');
        values.set('valorUPSenior', 'LM Value');
        values.set('valorUPSUB23', 'U23 LM Value');
        values.set('valorUPSUB21', 'U21 LM Value');
        values.set('valorUPSUB18', 'U18 LM Value');
        values.set('avgLMValue', 'Average LM Value');
        if (window.sport === "soccer") {
            values.set('valor11', 'TOP 11');
            values.set('valor11_23', 'U23 TOP 11');
            values.set('valor11_21', 'U21 TOP 11');
            values.set('valor11_18', 'U18 TOP 11');
        } else {
            values.set('valor11', 'TOP 21');
            values.set('valor11_23', 'U23 TOP 21');
            values.set('valor11_21', 'U21 TOP 21');
            values.set('valor11_18', 'U18 TOP 21');
        }

        values.set('noNac', 'Foreigners');
        values.set('elo', 'ELO Score');
        values.set('elo23', 'U23 ELO Score');
        values.set('elo21', 'U21 ELO Score');
        values.set('elo18', 'U18 ELO Score');
        values.set('numJugadores', 'Number of players');
        values.set('leagues', 'Leagues');
        values.set('world_leagues_all', 'World Leagues');
        values.set('youth_leagues_all', 'Youth Leagues');
        values.set('world_youth_leagues_all', 'Youth World Leagues');
        values.set('federation_leagues', 'Federation Leagues');
        values.set('cup', 'Cups');
        values.set('cup_u23', 'U23 Cups');
        values.set('cup_u21', 'U21 Cups');
        values.set('cup_u18', 'U18 Cups');
        values.set('special_cup', 'Special Cups');
        values.set('transfer_value', 'Transfers Cost');
        values.set('transfer_value23', 'U23 Transfers Cost');
        values.set('transfer_value21', 'U21 Transfers Cost');

        values.set('elo_promedio', 'Average ELO');

        if (window.sport === "soccer") {
            values.set('idEquipo', 'Team ID');
        } else {
            values.set('idEquipo', 'Team ID');
        }


        values.set('tmvalueSenior', 'LM Transfers Cost');
        values.set('tmvalueSUB23', 'U23 LM Transfers Cost');
        values.set('tmvalueSUB21', 'U21 LM Transfers Cost');
        if (window.sport === "soccer") {
            values.set('edadTop11', 'TOP 11 Age');
            values.set('edadSUB23', 'U23 TOP 11 Age');
        } else {
            values.set('edadTop11', 'TOP 21 Age');
            values.set('edadSUB23', 'U23 TOP 21 Age');
        }

        if (window.sport === "soccer") {
            values.set('salario11', 'TOP 11 Salary');
            values.set('salario11_23', 'U23 TOP 11 Salary');
            values.set('salario11_21', 'U21 TOP 11 Salary');
            values.set('edadSUB21', 'U21 TOP 11 Age');
            values.set('edadSUB18', 'U18 TOP 11 Age');
        } else {
            values.set('salario11', 'TOP 21 Salary');
            values.set('salario11_23', 'U23 TOP 21 Salary');
            values.set('salario11_21', 'U21 TOP 21 Salary');
            values.set('edadSUB21', 'U21 TOP 21 Age');
            values.set('edadSUB18', 'U18 TOP 21 Age');
        }
        values.set('edad', 'Age');
        values.set('edadUPSenior', 'LM Age');
        values.set('edadUPSUB23', 'U23 LM Age');
        values.set('edadUPSUB21', 'U21 LM Age');
        values.set('edadUPSUB18', 'U18 LM Age');

        let contenidoNuevo = '<div id="testClick" style="margin: 0 auto; text-align:center;">'
        getNativeTableStyles();

        ///MENU TABLE
        contenidoNuevo += "<table id=showMenu style='margin: 0 auto; text-align:center;'><thead style='background-color:" + GM_getValue("bg_native") + "; color:" + GM_getValue("color_native") + ";'><tr>";
        contenidoNuevo += '<th style="padding:4px; margin: 0 auto; text-align:center;" colspan="4">Stats Xente</th>';
        contenidoNuevo += "</tr></thead>";
        let styleTable = " style='width:93%; display:none;'";
        let styleIcon = ""
        let styleSep = "style='padding-top:5px;'";

        if (GM_getValue("show_league_selects") === true) {
            styleTable = " style='width:93%; margin: 0 auto; text-align:left;'";
            styleIcon = " active"
            styleSep = " style='display:none;'";

        }

        contenidoNuevo += "<tr><td></td><td style='padding-top:5px' colspan='2'>";
        contenidoNuevo += '<div id="moreInfo" class="expandable-icon' + styleIcon + '" style="margin: 0 auto; text-align:center; cursor:pointer; background-color:' + GM_getValue("bg_native") + ';"><div id="line1" class="line"></div><div  id="line2" class="line"></div></div></center>';
        contenidoNuevo += "</td><td></td></tr>";
        contenidoNuevo += "<tr><td colspan='5' id='separatorTd'" + styleSep + "></td></tr>";
        contenidoNuevo += "</table>";


        contenidoNuevo += '<table id=show3' + styleTable + '><tr><td><label>';

        if ("valor" === initialValues[detected_cat]) {
            contenidoNuevo += '<input class="statsxente" type="checkbox" checked id="valor" value="Value">Value</label></td>';
        } else {
            contenidoNuevo += '<input class="statsxente" type="checkbox" id="valor" value="Value">Value</label></td>';
        }


        values.forEach(function (valor, clave) {

            if (clave === "valorUPSenior") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "valor11") {
                contenidoNuevo += "</tr><tr>";
            }
            if (clave === "elo") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "leagues") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "leagues_all") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "cup") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "transfer_value") {
                contenidoNuevo += "</tr><tr>";
            }


            if (clave === "tmvalueSenior") {
                contenidoNuevo += "</tr><tr>";
            }
            if (clave === "tmvalueSenior") {
                contenidoNuevo += "</tr><tr>";
            }

            if (clave === "salario11") {
                contenidoNuevo += "</tr><tr>";
            }


            if (clave === "edad") {
                contenidoNuevo += "</tr><tr>";
            }


            if (clave === initialValues[detected_cat]) {
                contenidoNuevo += '<td><label><input class="statsxente" type="checkbox" checked value="' + valor + '" id="' + clave + '">' + valor + '</label></td>';
            } else {
                contenidoNuevo += '<td><label><input class="statsxente" type="checkbox" value="' + valor + '" id="' + clave + '">' + valor + '</label></td>';
            }
        });
        contenidoNuevo += "</tr>"

        let cats_elo = {}
        cats_elo["senior"] = "SENIOR";
        cats_elo["world"] = "SENIOR";
        cats_elo["u23"] = "U23";
        cats_elo["u21"] = "U21";
        cats_elo["u18"] = "U18";
        cats_elo["u23_world"] = "U23";
        cats_elo["u21_world"] = "U21";
        cats_elo["u18_world"] = "U18";

        let disabled = ""
        if (idComp === "null") {
            disabled = "disabled"
        }

        let cats_temp = ["SENIOR", "U23", "U21", "U18"];
        contenidoNuevo += "<tr style='margin: 0 auto; text-align: center;'>"
        contenidoNuevo += '<td colspan="2"><label><input class="statsxente" type="checkbox" value="ELOCompare" id="ELOCompare">ELO Compare</label></td>';
        contenidoNuevo += '<td colspan="1"></td>';
        contenidoNuevo += '<td colspan="2"><label><input class="statsxente" type="checkbox" value="TeamStats" id="TeamStats" ' + disabled + '>Team Stats</label></td>';
        contenidoNuevo += "</tr>"
        contenidoNuevo += '<tr style="margin: 0 auto; text-align: center; display:none;" id="trELOCompare"><td colspan="5">Category: '
        contenidoNuevo += '<select id="catSelect" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; height: 3em; border-color: white; color: ' + GM_getValue("color_native")
        contenidoNuevo += '; font-family: Roboto; font-weight: bold; font-size: 13px; box-sizing: border-box; vertical-align: middle;">'
        for (let i = 0; i < cats_temp.length; i++) {
            let tmp = ""
            if (cats_elo[urlParams.get('type')] === cats_temp[i]) {
                tmp = "selected"
            }
            contenidoNuevo += "<option value='" + cats_temp[i] + "' " + tmp + ">" + cats_temp[i] + "</option>"
        }
        contenidoNuevo += '</select>  <button class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size: 13px; height: 3em; padding: 0 10px; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; vertical-align: middle;" id="eloCompareButton"><i class="bi bi-graph-up" style="font-style:normal;"> ELO Compare</i></button></td></tr>'
        //Team Stats data
        contenidoNuevo += '<tr style="margin: 0 auto; text-align: center; display:none;" id="trTeamStats"><td colspan="5">Stats: '
        contenidoNuevo += '<select id="statsSelect" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; border-color: white; color: ' + GM_getValue("color_native")
        contenidoNuevo += '; font-family: Roboto; font-weight: bold; font-size: revert;">'
        contenidoNuevo += GM_getValue("statsTeamsSelect_" + window.sport)
        contenidoNuevo += '</select>'





        contenidoNuevo += "</table></center>"
        contenidoNuevo += "</div></br>";


        if (idComp !== "null") {

            contenidoNuevo += "<table style='width:80%; margin: 0 auto; text-align:center;'><tr>"
            let color = GM_getValue("bg_native")
            contenidoNuevo += '<td><button class="btn-comp-fed" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="todos">All against all</button></td>'
            contenidoNuevo += '<td><button class="btn-comp-fed" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="directosSIN">Direct confrontations [Without ties]</button></td>'
            contenidoNuevo += '<td><button class="btn-comp-fed" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="directosCON">Direct confrontations [With ties]</button></td>'
            contenidoNuevo += "</tr>"

            contenidoNuevo += '<tr><td colspan="3"><button class="btn-comp-fed" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="desgloseSIN">Users Points [Without ties]</button>'
            contenidoNuevo += '&nbsp;<button class="btn-comp-fed" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold; font-size:revert;" id="desgloseCON">Users Points [With ties]</button></td>'

            contenidoNuevo += "</tr>"

            contenidoNuevo += "</table></br>"



            let darkerColor = darkenColor(color, 25);

            document.styleSheets[0].insertRule(
                '.btn-comp-fed:hover { background-color: ' + darkerColor + ' !important; }',
                document.styleSheets[0].cssRules.length
            );

            values.set('valor', 'Value');
            elems = document.getElementsByClassName("nice_table");
            tabla = elems[0]
            tabla.insertAdjacentHTML('beforebegin', contenidoNuevo);


            ///COM FED BUTTONS
            document.getElementById("todos").addEventListener('click', function () {
                let link = "https://statsxente.com/MZ1/View/FEDCOMP_ContraTodos_VIEW.php?tamper=yes&id=" + idComp + "&idioma=" + window.lang
                openWindow(link, 0.75, 1.1);
            });
            document.getElementById("directosSIN").addEventListener('click', function () {
                let link = "https://statsxente.com/MZ1/View/FEDCOMP_Directos_VIEW.php?tamper=yes&id=" + idComp + "&idioma=" + window.lang
                openWindow(link, 0.75, 1.1);
            });
            document.getElementById("directosCON").addEventListener('click', function () {
                let link = "https://statsxente.com/MZ1/View/FEDCOMP_DirectosEmpates_VIEW.php?tamper=yes&id=" + idComp + "&idioma=" + window.lang
                openWindow(link, 0.75, 1.1);
            });

            document.getElementById("desgloseSIN").addEventListener('click', function () {
                let link = "https://statsxente.com/MZ1/Lecturas/getDesglosePuntosFede.php?tamper=yes&idComp=" + idComp + "&idioma=" + window.lang + "&idLiga=" + urlParams.get('fsid')
                openWindow(link, 0.75, 1.1);
            });

            document.getElementById("desgloseCON").addEventListener('click', function () {
                let link = "https://statsxente.com/MZ1/Lecturas/getDesglosePuntosFedeEmpates.php?tamper=yes&idComp=" + idComp + "&idioma=" + window.lang + "&idLiga=" + urlParams.get('fsid')
                openWindow(link, 0.75, 1.1);
            });

        } else {

            values.set('valor', 'Value');
            elems = document.getElementsByClassName("nice_table");
            tabla = elems[0]
            tabla.insertAdjacentHTML('beforebegin', contenidoNuevo);

        }



        //Team Stats

        document.getElementById("TeamStats").addEventListener('click', function () {

            let checkboxes = document.querySelectorAll('.statsxente');
            checkboxes.forEach(function (checkbox) {
                if (checkbox.id !== "TeamStats") {
                    checkbox.checked = false;
                }
            });

            if (document.getElementById("trTeamStats").style.display === "none") {
                document.getElementById("trTeamStats").style.display = "table-row";
                document.getElementById("trELOCompare").style.display = "none";
            } else {
                document.getElementById("trTeamStats").style.display = "none";
            }

        });


        document.getElementById("statsSelect").addEventListener('change', function () {

            let elems = document.getElementsByClassName("nice_table");
            let tabla = elems[0]
            let filas = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");

            for (let i = 0; i < filas.length; i++) {
                if (checkClassNameExists(filas[i], searchClassName)) {
                    let celda = filas[i].cells[1];
                    let team_data = extractTeamData(celda.getElementsByTagName("a"));
                    let id = team_data[0]
                    let celdas = filas[i].getElementsByTagName("td");
                    let ultimaCelda = celdas[celdas.length - 2];
                    let selects = document.getElementsByTagName('select');
                    let index_select = 1;
                    if (selects[index_select] === undefined) {
                        index_select = 0;
                    }
                    let valor = 0
                    if (teams_stats[id] === undefined) {
                        valor = -1
                    } else {
                        let parsedValue = evaluarExpresion(document.getElementById("statsSelect").value, teams_stats[id])
                        valor = new Intl.NumberFormat(window.userLocal).format(Number.parseFloat(parsedValue).toFixed(2))

                    }

                    ultimaCelda.innerHTML = valor;
                }
            }




            let thead = tabla.querySelector('thead');
            let tr = thead.querySelectorAll('tr');
            let td = tr[0].querySelectorAll('th');
            let select = document.getElementById("statsSelect");
            td[td.length - 2].textContent = select.options[select.selectedIndex].text



        });


        document.getElementById("eloCompareButton").style.padding = "5px 3px";
        document.getElementById("eloCompareButton").style.width = "9em";

        document.getElementById("eloCompareButton").addEventListener('click', function () {
            let elems = document.getElementsByClassName("nice_table");
            let tabla = elems[0]
            let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=elo_compare&lang=" + window.lang + "&category=" + document.getElementById("catSelect").value + "&sport=" + window.sport
            let cont = 0
            for (let i = 0; i < tabla.rows.length; i++) {
                let fila = tabla.rows[i];
                if (fila.cells.length > 1) {
                    let checkboxes = fila.cells[1].querySelectorAll("input[type='checkbox']");
                    checkboxes.forEach(function (checkbox) {
                        if (checkbox.checked) {
                            if (cont < 5) {
                                link += "&team_name" + cont + "=" + encodeURIComponent(checkbox.value) + "&team_id" + cont + "=" + checkbox.id
                                cont++;
                            }
                        }
                    });
                }
            }
            openWindow(link, 0.95, 1.25);
        });
        document.getElementById("ELOCompare").addEventListener('click', function () {
            let checkboxes = document.querySelectorAll('.statsxente');
            checkboxes.forEach(function (checkbox) {
                if (checkbox.id !== "ELOCompare") {
                    checkbox.checked = false;
                }
            });
            if (!document.getElementById("eloCompareCol")) {
                let elems = document.getElementsByClassName("nice_table");
                let tabla = elems[0]
                for (let fila of tabla.rows) {
                    const nuevaCelda = fila.rowIndex === 0 ? document.createElement('th') : document.createElement('td');
                    if (fila.rowIndex > 0) {
                        let team_data = extractTeamData(fila.cells[1].getElementsByTagName('a'))
                        nuevaCelda.innerHTML = '<input class="statsxente1" type="checkbox" value="' + team_data[1] + '" id="' + team_data[0] + '">';
                    }

                    fila.insertBefore(nuevaCelda, fila.cells[1]);
                    if (fila.rowIndex === 0) {
                        fila.cells[1].id = "eloCompareCol"
                        fila.cells[2].style.width = "175px"
                    }
                }
            } else {
                let elems = document.getElementsByClassName("nice_table");
                let table = elems[0]
                let th = document.getElementById("eloCompareCol");
                let columnIndex = th.cellIndex;
                for (let i = 0; i < table.rows.length; i++) {
                    let row = table.rows[i];
                    let cell = row.cells[columnIndex];
                    if (cell.style.display === 'none') {
                        cell.style.display = '';
                        th.style.fontWeight = 'normal';
                    } else {
                        cell.style.display = 'none';
                        th.style.fontWeight = 'bold';
                    }
                }
            }

            if (document.getElementById("trELOCompare").style.display === "none") {
                document.getElementById("trELOCompare").style.display = "table-row";
                document.getElementById("trTeamStats").style.display = "none";

            } else {
                document.getElementById("trELOCompare").style.display = "none";
            }

        });






        if (GM_getValue("show_league_selects") === true) {

            document.getElementById("line2").style.transform = 'rotateZ(0deg)';
            document.getElementById("line1").style.transform = 'rotateZ(180deg)';
            document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
        }


        values.forEach(function (valor, clave) {

            let elemento = document.getElementById(clave);
            elemento.addEventListener('click', handleClick);

        });

        let thWidth = "7.5em"

        if (idComp !== "null") {
            thWidth = "5.5em"
        }

        let nuevaCeldaEncabezado = document.createElement("th");
        nuevaCeldaEncabezado.textContent = values.get(initialValues[detected_cat]);
        nuevaCeldaEncabezado.style.textAlign = 'center';
        nuevaCeldaEncabezado.style.maxWidth = thWidth;
        nuevaCeldaEncabezado.style.width = thWidth;
        nuevaCeldaEncabezado.style.whiteSpace = 'nowrap';
        nuevaCeldaEncabezado.style.overflow = 'hidden';
        nuevaCeldaEncabezado.style.textOverflow = 'ellipsis';

        let ser = document.getElementsByClassName("seriesHeader")


        let table_index = 0;
        for (let kl = 0; kl < ser.length; kl++) {
            if (document.getElementsByClassName("seriesHeader")[kl].parentNode.parentNode.className === "nice_table") {
                table_index = kl
            }


        }

        let widthTeam = "180px"

        if (idComp !== "null") {
            widthTeam = "150px";
        }


        document.getElementsByClassName("seriesHeader")[table_index].cells[1].style.width = widthTeam
        document.getElementsByClassName("seriesHeader")[table_index].appendChild(nuevaCeldaEncabezado);

        if (idComp !== "null") {

            let nuevaColumna1 = document.getElementsByClassName("seriesHeader")[table_index].insertCell(2);
            nuevaColumna1.outerHTML = "<th>Federation</th>"
            nuevaColumna1.style.textAlign = 'center';


            let tds = document.querySelectorAll('.nice_table td');
            let ths = document.querySelectorAll('.nice_table th');

            tds.forEach(td => {
                td.style.paddingLeft = "3px";
                td.style.paddingRight = "3px";
            });

            ths.forEach(th => {
                th.style.paddingLeft = "3px";
                th.style.paddingRight = "3px";
            });

        }


        nuevaCeldaEncabezado = document.createElement("th");
        nuevaCeldaEncabezado.textContent = "Stats Xente";
        nuevaCeldaEncabezado.style.textAlign = 'center';
        document.getElementsByClassName("seriesHeader")[table_index].appendChild(nuevaCeldaEncabezado);


        if (tabla.getElementsByTagName("tbody")[0].innerHTML.includes("mazyar")) {
            searchClassName = "responsive-hide"
        }

        let contIds = 0
        let filasDatos = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");
        for (let i = 0; i < filasDatos.length; i++) {
            if (checkClassNameExists(tabla.rows[i + 1], searchClassName)) {
                let celda = tabla.rows[i + 1].cells[1];
                let team_data = extractTeamData(celda.getElementsByTagName("a"));
                let id = team_data[0]
                let equipo = team_data[1]

                linkIds += "&idEquipo" + contIds + "=" + id
                contIds++
                celda.innerHTML += "<input type='hidden' id='team_" + id + "' value='" + equipo + "'/>"
            }

        }



        ///DIV PROGRESS
        setTimeout(function () {


            (function () {
                document.getElementById("moreInfo").addEventListener('click', function () {
                    document.getElementById("moreInfo").classList.toggle('active');

                    if (document.getElementById("moreInfo").classList.contains("active")) {
                        document.getElementById("line2").style.transform = 'rotateZ(0deg)';
                        document.getElementById("line1").style.transform = 'rotateZ(180deg)';
                        document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
                        $('#separatorTd').fadeOut(1);
                        document.getElementById("separatorTd").style.paddingTop = "5px";
                        $('#show3').fadeIn('slow');
                    } else {
                        document.getElementById("line2").style.transform = 'rotateZ(45deg)';
                        document.getElementById("line1").style.transform = 'rotateZ(-45deg)';
                        document.getElementById("moreInfo").style.transform = 'rotateZ(45deg)';
                        $('#separatorTd').fadeIn(1);
                        $('#show3').fadeOut('slow');
                    }



                });
            })();

        }, 200);

        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_teams.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + linkIds,
            headers: {
                "Content-Type": "application/json"
            },
            onload: function (response) {
                let jsonResponse = JSON.parse(response.responseText);
                teams_data = jsonResponse;
                let filasDatos = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");
                for (let i = 0; i < filasDatos.length; i++) {
                    if (checkClassNameExists(filasDatos[i], searchClassName)) {
                        let celda = filasDatos[i].cells[1]
                        let team_data = extractTeamData(celda.getElementsByTagName("a"));
                        let id = team_data[0]
                        let equipo = team_data[1]

                        let nuevaColumna = document.createElement("td");
                        let valor = 0;

                        if (jsonResponse[id] && jsonResponse[id][initialValues[detected_cat]] !== undefined) {
                            valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[id][initialValues[detected_cat]]))
                        }
                        nuevaColumna.innerHTML = valor
                        nuevaColumna.style.textAlign = 'center';
                        filasDatos[i].appendChild(nuevaColumna);


                        if (idComp !== "null") {
                            let nuevaColumna1 = filasDatos[i].insertCell(2);
                            nuevaColumna1.innerHTML = "<img alt='' src='https://www.managerzone.com/dynimg/pic.php?type=federation&fid=" + fl_data["federations"][fl_data['teams'][id]['nombreFede']]['idFede'] + "&size=small&sport=soccer' width='10px' height='10px'/> <span style='color:red;'>" + fl_data['teams'][id]['nombreFede'] + "</span>";
                            nuevaColumna1.style.textAlign = 'left';
                        }

                        let eloType = 1
                        if (window.sport === "soccer") { eloType = 2 }
                        let cats_elo = {}
                        cats_elo["senior"] = "SENIOR";
                        cats_elo["seniorw"] = "SENIOR";
                        cats_elo["SUB23"] = "U23";
                        cats_elo["SUB21"] = "U21";
                        cats_elo["SUB18"] = "U18";
                        cats_elo["SUB23w"] = "U23";
                        cats_elo["SUB21w"] = "U21";
                        cats_elo["SUB18w"] = "U18";

                        let cat = cats[detected_cat]
                        if (cat !== "senior") { eloType = 3 }


                        let flagSenior = 0, flagSub23 = 0, flagSub21 = 0, flagSub18 = 0;
                        if (jsonResponse[id]["elo"] > 0) { flagSenior = 1 }
                        if (jsonResponse[id]["elo23"] > 0) { flagSub23 = 1 }
                        if (jsonResponse[id]["elo21"] > 0) { flagSub21 = 1 }
                        if (jsonResponse[id]["elo18"] > 0) { flagSub18 = 1 }

                        let buttonDisplay = "display:block;";
                        nuevaColumna = document.createElement("td");
                        nuevaColumna.style.margin = '0 auto';
                        nuevaColumna.style.textAlign = 'center';

                        let iner = ""
                        let spanButtonDisplay = "flex";
                        if (GM_getValue("collapseLeagueButtons")) {
                            iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/main_icon.png'
                                 width='${GM_getValue("league_image_size")}px'
                                  height='${GM_getValue("league_image_size")}px'
                                  id='but_tog${id}'
                                  style='cursor:pointer;'/>`;
                            spanButtonDisplay = "none";
                        }

                        iner += `<span id='extraButs${id}' style='gap: 2px; display:${spanButtonDisplay};'>`;

                        iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/detail.png'
  width='${GM_getValue("league_image_size")}px'
  height='${GM_getValue("league_image_size")}px'
  id='but${id}'
  style='cursor:pointer;'/>`;

                        if (GM_getValue("league_graph_button") === "checked") {
                            iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/graph.png'
      width='${GM_getValue("league_image_size")}px'
      height='${GM_getValue("league_image_size")}px'
      id='but1${id}' style='cursor:pointer;'/>`;
                        }

                        if (GM_getValue("league_report_button") === "checked") {
                            iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/report.png'
      width='${GM_getValue("league_image_size")}px'
      height='${GM_getValue("league_image_size")}px'
      id='but2${id}' style='cursor:pointer;'/>`;
                        }

                        if (GM_getValue("league_calendar_button") === "checked") {
                            iner += `<img alt='' src='https://statsxente.com/MZ1/View/Images/calendar.png'
      width='${GM_getValue("league_image_size")}px'
      height='${GM_getValue("league_image_size")}px'
      id='but3${id}' style='cursor:pointer;'/>`;
                        }

                        iner += `</span>`;

                        nuevaColumna.innerHTML = iner
                        filasDatos[i].appendChild(nuevaColumna);
                        nuevaColumna = document.createElement("td");



                        if (GM_getValue("collapseLeagueButtons")) {
                            document.querySelector(`#but_tog${id}`).addEventListener('click', function (e) {
                                e.stopPropagation();
                                const extra = document.querySelector(`#extraButs${id}`);
                                const isOpen = extra.style.display !== 'none';
                                document.querySelectorAll('[id^="extraButs"]').forEach(el => el.style.display = 'none');
                                extra.style.display = isOpen ? 'none' : 'flex';
                            });
                        }


                        (function (currentId, currentLSport, lang) {
                            document.getElementById("but1" + currentId)?.addEventListener('click', function () {
                                let link = "https://statsxente.com/MZ1/Graficos/graficoProgresoEquipo.php?idEquipo=" + currentId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency") + "&deporte=" + currentLSport;
                                openWindow(link, 0.95, 1.25);
                            });
                        })(id, window.lsport, window.lang);


                        (function (currentId, currentLSport, lang, currentCat) {
                            document.getElementById("but2" + currentId)?.addEventListener('click', function () {
                                let src = "filtroGraficoEquiposHistoricoHockey";
                                if (currentLSport === "F") {
                                    src = "filtroGraficoLinealEquiposHistorico";
                                }

                                let link = "https://statsxente.com/MZ1/View/" + src + ".php?tamper=yes&categoria=" + currentCat + "&idEquipo=" + currentId + "&idioma=" + lang + "&modal=yes&valor=nota&season=75&season_actual=75&equipo=-"
                                openWindow(link, 0.95, 1.25);
                            });
                        })(id, window.lsport, window.lang, cat);


                        (function (currentId, currentEquipo, currentCat, currentSport, lang) {
                            document.getElementById("but" + currentId)?.addEventListener('click', function () {
                                let link = "https://statsxente.com/MZ1/View/filtroStatsEquiposHistorico.php?tamper=no&idEquipo=" + currentId + "&idioma=" + lang + "&modal=yes&deporte=" + currentSport + "&season=77&season_actual=77&categoria=" + currentCat + "&equipo=" + currentEquipo + "&cerrar=no";
                                openWindow(link, 0.95, 1.25);
                            });
                        })(id, equipo, cat, window.sport, window.lang);




                        (function (currentId, type, currentCat, currentSport, lang, flagS, flagS23, flagS21, flagS18) {
                            document.getElementById("but3" + currentId)?.addEventListener('click', function () {
                                let link = "https://statsxente.com/MZ1/Graficos/graficoRachaEquipoELO.php?tamper=yes&team_id=" + currentId + "&idioma=" + lang + "&deporte=" + currentSport + "&type=" + type + "&cat=" + currentCat + "&flagSenior=" +
                                    flagS + "&flagSub23=" + flagS23 + "&flagSub21=" + flagS21 + "&flagSub18=" + flagS18;
                                openWindow(link, 0.95, 1.25);
                            });
                        })(id, eloType, cats_elo[cat], window.sport, window.lang, flagSenior, flagSub23, flagSub21, flagSub18);

                    }

                }
                let thead = document.getElementsByClassName("seriesHeader")[table_index]
                let ths = thead.querySelectorAll("th");
                ths.forEach(function (th, index) {
                    th.addEventListener("click", function () {
                        ordenarTabla(index, true, "nice_table", true);
                    });
                });
            }
        });


    }
    //Show match heat map
    function heatMap() {
        let links = document.querySelectorAll("a.matchIcon.large.shadow");
        links.forEach(function (link) {
            let icon = link.querySelector("i");
            if (icon && icon.textContent.trim() === "2D") {
                link.addEventListener("click", function () {


                    let overlay = document.getElementById('game-overlay-close');

                    let intervalId = setInterval(() => {
                        let style = window.getComputedStyle(overlay);
                        if (style.display === 'none') {


                            let div = document.getElementById("gameContent");
                            let button = '</br><button id="showHeatMap" class="btn-save" style="border: 2px solid white; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold;font-size:revert; width:7em; padding: 2px 2px;">'
                            button += '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-radar" viewBox="0 0 16 16">'
                            button += '<path d="M6.634 1.135A7 7 0 0 1 15 8a.5.5 0 0 1-1 0 6 6 0 1 0-6.5 5.98v-1.005A5 5 0 1 1 13 8a.5.5 0 0 1-1 0 4 4 0 1 0-4.5 3.969v-1.011A2.999 2.999 0 1 1 11 8a.5.5 0 0 1-1 0 2 2 0 1 0-2.5 1.936v-1.07a1 1 0 1 1 1 0V15.5a.5.5 0 0 1-1 0v-.518a7 7 0 0 1-.866-13.847"/></svg>'
                            button += ' Heat Map</button>'

                            div.insertAdjacentHTML('beforeend', button);
                            let elemento = document.getElementById('showHeatMap');
                            elemento.addEventListener('click', function () {
                                let mapaGoles = {};
                                let mapaPenalties = {};
                                let mapaCards = {};
                                let mapaSaves = {};
                                let mapaMisses = {}

                                let urlParamsAux = new URLSearchParams(window.location.search);

                                let match_id = urlParamsAux.get("mid")
                                fetch("https://www.managerzone.com/matchviewer/getMatchFiles.php?type=stats&mid=" + match_id + "&sport=" + window.sport, {
                                    method: "GET",
                                    credentials: "include"
                                })
                                    .then(response => response.text())
                                    .then(text => {
                                        let parser = new DOMParser();
                                        let xmlDoc = parser.parseFromString(text, "text/xml");
                                        let players = xmlDoc.getElementsByTagName("Player");

                                        for (let i = 0; i < players.length; i++) {
                                            let player = players[i];
                                            let nombre = player.getAttribute("name");
                                            let goles = player.getElementsByTagName("Goal");

                                            if (goles.length > 0) {
                                                mapaGoles[nombre] = [];
                                                for (let j = 0; j < goles.length; j++) {
                                                    let gol = goles[j];
                                                    let toDecrement = -3;
                                                    if (window.sport === "soccer") { toDecrement = 0 }
                                                    mapaGoles[nombre].push({
                                                        frame: gol.getAttribute("frame") - toDecrement,
                                                        time: gol.getAttribute("time")
                                                    });
                                                }
                                            }

                                            let penalties = player.getElementsByTagName("Penalty");
                                            if (penalties.length > 0) {
                                                mapaPenalties[nombre] = [];
                                                for (let j = 0; j < penalties.length; j++) {
                                                    let penalty = penalties[j];
                                                    let toDecrement = 0;
                                                    if (window.sport === "soccer") { toDecrement = 4 }
                                                    mapaPenalties[nombre].push({
                                                        frame: penalty.getAttribute("frame") - toDecrement,
                                                        time: penalty.getAttribute("time")
                                                    });
                                                }
                                            }

                                            let cards = player.getElementsByTagName("Card");
                                            if (cards.length > 0) {
                                                mapaCards[nombre] = [];
                                                for (let j = 0; j < cards.length; j++) {
                                                    let card = cards[j];
                                                    let toDecrement = 0;
                                                    if (window.sport === "soccer") { toDecrement = 10 }
                                                    mapaCards[nombre].push({
                                                        frame: card.getAttribute("frame") - toDecrement,
                                                        time: card.getAttribute("time"), type: card.getAttribute("type")
                                                    });
                                                }
                                            }

                                            let saves = player.getElementsByTagName("Save");
                                            if (saves.length > 0) {
                                                mapaSaves[nombre] = [];
                                                for (let j = 0; j < saves.length; j++) {
                                                    let save = saves[j];
                                                    let toDecrement = -2;
                                                    if (window.sport === "soccer") {
                                                        toDecrement = -2
                                                        mapaSaves[nombre].push({
                                                            frame: save.getAttribute("frame") - toDecrement,
                                                            time: save.getAttribute("time"), team_id: save.getAttribute("team")
                                                        });
                                                    } else {
                                                        toDecrement = 5
                                                        mapaSaves[nombre].push({
                                                            frame: save.getAttribute("frame") - toDecrement,
                                                            time: save.getAttribute("time"), team_id: save.parentNode.getAttribute("teamId")
                                                        });
                                                    }
                                                }
                                            }

                                            let misses = player.getElementsByTagName("Miss");
                                            if (misses.length > 0) {
                                                mapaMisses[nombre] = [];
                                                for (let j = 0; j < misses.length; j++) {
                                                    let miss = misses[j];
                                                    let toDecrement = 0;
                                                    if (window.sport === "soccer") { toDecrement = 6 }
                                                    mapaMisses[nombre].push({
                                                        frame: miss.getAttribute("frame") - toDecrement,
                                                        time: miss.getAttribute("time")
                                                    });
                                                }
                                            }
                                        }
                                    });

                                let porAncho = 0.95; let porAlto = 0.9;
                                let ventanaAncho = (window.innerWidth) * porAncho
                                let ventanaAlto = (window.innerHeight) * porAlto
                                let ventanaIzquierda = (window.innerWidth - ventanaAncho) / 2;
                                let ventanaArriba = (window.innerHeight - ventanaAlto) / 2;
                                let opcionesVentana = "width=" + ventanaAncho +
                                    ",height=" + ventanaAlto +
                                    ",left=" + ventanaIzquierda +
                                    ",top=" + ventanaArriba;
                                let link = "https://statsxente.com/MZ1/View/heatMapHockey.php"
                                if (window.sport === "soccer") {
                                    link = "https://statsxente.com/MZ1/View/heatMapSoccer.php"
                                }
                                let newWin = window.open(link, '_blank', opcionesVentana);
                                let mapa = {};
                                for (let team of MyGame.prototype.mzlive.m_match.m_teams) {
                                    for (let player of team.m_players) {
                                        mapa[player.m_id] = { "name": player.m_name, "id": player.m_id, "team_name": team.m_name, "team_id": team.m_teamId }
                                    }
                                }
                                window.addEventListener('message', (event) => {
                                    if (event.data === 'readyToReceive') {
                                        newWin.postMessage({
                                            miData: MyGame.prototype.mzlive.m_match.matchBuffer, teams: mapa,
                                            map_goals: mapaGoles, map_penalties: mapaPenalties, map_cards: mapaCards,
                                            map_saves: mapaSaves, map_misses: mapaMisses
                                        }, '*');
                                    }
                                });

                            });

                            clearInterval(intervalId);
                        }
                    }, 500); //




                });
            }
        });

    }
    //Match page
    async function match() {
        let tablas = document.querySelectorAll('table.hitlist.statsLite.marker');
        let tablasJugadores = document.querySelectorAll('table.hitlist.statsLite.marker.tablesorter');
        let homeStats = []
        let awayStats = []
        if (tablasJugadores.length > 0) {
            let clase = "loader-" + window.sport
            let txtToInsert =
                "<br>" +
                "<div style='text-align:center;'>" +
                "<div id='hp_loader' style='width:50%; margin:0 auto;'>" +
                "<div style='text-align:center;'><b>Loading...</b></div>" +
                "<div id='loader' class='" + clase + "' style='height:15px;'></div>" +
                "</div>" +
                "</div>";
            tablas[1].insertAdjacentHTML("afterend", txtToInsert);
            getCurrencies()
            let pids = new Set();
            let limitPlayers = 11;
            if (window.sport === "hockey") {
                limitPlayers = 21;
            }

            let contPlayers = 0;
            tablasJugadores[0].querySelectorAll('a').forEach(a => {

                const href = a.getAttribute('href');

                if (href && href.includes('pid')) {
                    const match = href.match(/pid=([0-9]+)/i);

                    if (match) {
                        if (contPlayers < limitPlayers) {
                            pids.add({ player_id: match[1], initial: true });
                            contPlayers++
                        } else {
                            pids.add({ player_id: match[1], initial: false });
                        }
                    }

                }
            });

            let homePids = Array.from(pids);
            pids = new Set();
            contPlayers = 0;

            tablasJugadores[1].querySelectorAll('a').forEach(a => {

                const href = a.getAttribute('href');

                if (href && href.includes('pid')) {
                    const match = href.match(/pid=([0-9]+)/i);

                    if (match) {
                        if (contPlayers < limitPlayers) {
                            pids.add({ player_id: match[1], initial: true });
                            contPlayers++
                        } else {
                            pids.add({ player_id: match[1], initial: false });
                        }
                    }
                }
            });
            let awayPids = Array.from(pids);
            let tablaOriginal = tablas[1]

            let contenedor = document.getElementById('match-info-wrapper');
            let links = contenedor.querySelectorAll('a');
            let cont = 0;
            let teamIds = [];

            links.forEach(link => {
                if (link.href.includes('tid=') && cont < 2) {

                    let urlParams = new URLSearchParams(new URL(link.href).search);
                    let team_id = urlParams.get("tid");

                    if (team_id) {
                        teamIds.push(team_id);
                        cont++;
                    }
                }
            });
            [homeStats, awayStats] = await Promise.all([
                getTeamMatchStats(teamIds[0], homePids),
                getTeamMatchStats(teamIds[1], awayPids)
            ]);

            let index = 0;
            if (window.sport === "hockey") {
                index = 1;
            }

            insertDataOnStatsTable(getRowClass(index), tablaOriginal, "Value", new Intl.NumberFormat(window.userLocal).format(Math.round(homeStats['value'])),
                new Intl.NumberFormat(window.userLocal).format(Math.round(awayStats['value'])))
            index++;
            insertDataOnStatsTable(getRowClass(index), tablaOriginal, "Salary", new Intl.NumberFormat(window.userLocal).format(Math.round(homeStats['salary'])),
                new Intl.NumberFormat(window.userLocal).format(Math.round(awayStats['salary'])))
            index++;
            insertDataOnStatsTable(getRowClass(index), tablaOriginal, "Age", new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(homeStats["age"]),
                new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(awayStats["age"]))
            index++;

            let nat = homeStats['nat']
            let noNat = homeStats['noNat']
            let total = nat + noNat;
            let natPercent = total ? (nat / total) * 100 : 0;
            let noNatPercent = total ? (noNat / total) * 100 : 0;

            let natColor = "#ff9800"
            let noNatColor = "#9e9e9e"


            let te = `
  <div style="
    position: relative;
    border-radius: 5px;
    width: 6em;
    height: 1em;
    display: flex;
    border: 1px solid #ccc;
    overflow: hidden;
    font-size: 0.9em;
    color: white;
    font-weight: bold;
    text-shadow: 0 0 2px black;
  ">
    <div style="width:${natPercent}%; background:${natColor};"></div>
    <div style="width:${noNatPercent}%; background:${noNatColor};"></div>

    <div style="
      position:absolute;
      top:0;
      left:0;
      width:100%;
      height:100%;
      display:flex;
      align-items:center;
      justify-content:center;
      pointer-events:none;
    ">
      ${nat}/${noNat}
    </div>
  </div>
`;


            nat = awayStats['nat']
            noNat = awayStats['noNat']
            total = nat + noNat;
            natPercent = total ? (nat / total) * 100 : 0;
            noNatPercent = total ? (noNat / total) * 100 : 0;

            let te1 = `
  <div style="
    position: relative;
    border-radius: 5px;
    width: 6em;
    height: 1em;
    display: flex;
    border: 1px solid #ccc;
    overflow: hidden;
    font-size: 0.9em;
    color: white;
    font-weight: bold;
    text-shadow: 0 0 2px black;
  ">
   <div style="width:${natPercent}%; background:${natColor};"></div>
    <div style="width:${noNatPercent}%; background:${noNatColor};"></div>

    <div style="
      position:absolute;
      top:0;
      left:0;
      width:100%;
      height:100%;
      display:flex;
      align-items:center;
      justify-content:center;
      pointer-events:none;
    ">
      ${nat}/${noNat}
    </div>
  </div>
`;


            insertDataOnStatsTable(getRowClass(index), tablaOriginal, "Nat/For", te, te1)
            document.getElementById("hp_loader").remove()

        }


        let team_div = document.getElementsByClassName("flex-grow-0 textCenter team-table block")
        if (team_div.length === 0) {
            team_div = document.getElementsByClassName("flex-grow-0 textCenter team-table no-match-buttons block")
        }
        let teams_ = []
        let urlParams = new URLSearchParams(window.location.search);
        let match_id = urlParams.get("mid")
        let cats_temp = ["SENIOR", "U23", "U21", "U18"];
        let cats_elo = {}
        cats_elo["senior"] = "SENIOR";
        cats_elo["U23"] = "U23";
        cats_elo["U21"] = "U21";
        cats_elo["U18"] = "U18";
        cats_elo["national_team"] = "SENIOR";
        cats_elo["national_team_U21"] = "U21";

        let linkIds = ""
        let contIds = 0
        for (let x = 0; x < 2; x++) {
            let as = team_div[x].getElementsByTagName("a")
            let urlObj = new URL("https://www.managerzone.com/" + as[0].getAttribute('href'));
            let params = new URLSearchParams(urlObj.search);
            let tidValue = params.get('tid');
            teams_[x] = { "team_name": as[0].innerHTML, "team_id": tidValue, "inserted": "" }
            linkIds += "&idEquipo" + contIds + "=" + tidValue
            contIds++
        }

        let elems = document.getElementsByClassName("hitlist " + window.sport + " statsLite marker tablesorter");
        let agesData = new Map()
        if (elems.length > 0) {
            agesData = new Map([...homeStats["playersData"], ...awayStats["playersData"]]);
            let a = document.querySelector('.flex-grow-1.block a');
            let urlForfeit = "https://statsxente.com/MZ1/Functions/tamper_matches_forfeit.php?sport=" + window.sport + "&match_id=" + match_id
            if (a !== null) {
                let url = new URL(a.href);
                let cid = url.searchParams.get('cid');
                if (cid !== null) { urlForfeit += "&cid=" + cid }
                let fsid = url.searchParams.get('fsid');
                if (fsid !== null) { urlForfeit += "&cid=" + fsid }
            }
            let age_res = 50
            let formMap
            if (GM_getValue("matchForfeit")) {
                age_res = await getMatchAgeRestriction(urlForfeit);
            }

            if (GM_getValue("matchForm")) {
                let flagForm = false
                for (let x = 0; x < 2; x++) {
                    if (teams_[x]['team_id'] === GM_getValue(window.sport + "_team_id")) {
                        flagForm = true
                    }
                }

                if (flagForm) {
                    formMap = await getPlayersForm()
                }
            }
            //Form data
            for (let x = 0; x < 2; x++) {
                let tabla = elems[x]
                let filas = tabla.getElementsByTagName("tr");
                for (let i = 2; i < filas.length - 1; i++) {
                    let fila = filas[i];
                    let tds = fila.querySelectorAll('td')
                    const a = tds[2].querySelector('a');
                    const url = new URL(a.href);
                    const pid = url.searchParams.get('pid');

                    if (GM_getValue("matchForfeit")) {
                        if (agesData.get(parseInt(pid)) <= age_res) {
                            tds[2].innerHTML = '<img style="visibility: hidden;" alt="" src="https://statsxente.com/MZ1/View/Images/stop.png" width="10px" height="10px"> ' + tds[2].innerHTML;
                        } else {
                            tds[2].innerHTML = '<img alt="" src="https://statsxente.com/MZ1/View/Images/stop.png" width="10px" height="10px"> ' + tds[2].innerHTML;
                        }
                    }

                    if (GM_getValue("matchForm")) {
                        if (teams_[x]['team_id'] === GM_getValue(window.sport + "_team_id")) {
                            let icon = "cir_verde";
                            if (formMap.get(pid) === "ko") {
                                icon = "cir_rojo";
                            }
                            fila.querySelector('td').innerHTML = '<img alt="" src="https://statsxente.com/MZ1/View/Images/' + icon + '.png" width="10px" height="10px"> ' + fila.querySelector('td').innerHTML;
                        }
                    }



                }
            }

        }

        let statsTable = Array.from(document.getElementsByClassName("hitlist statsLite marker")).filter(element => {
            const classes = Array.from(element.classList);
            return classes.length === 3 && classes.includes("hitlist") && classes.includes("statsLite") && classes.includes("marker");
        });
        let tfoot = statsTable[0].getElementsByTagName("tfoot")
        if (tfoot.length === 0) {


            GM_xmlhttpRequest({
                method: "GET",
                url: "https://statsxente.com/MZ1/Functions/tamper_elo_change_match.php?stx_u="+GM_getValue("stx_u","")+"&sport=" + window.sport + "&match_id=" + match_id,
                headers: {
                    "Content-Type": "application/json"
                },
                onload: function (response) {
                    let elo_data = JSON.parse(response.responseText);


                    elems = document.getElementsByClassName("hitlist " + window.sport + " statsLite marker tablesorter");

                    let newT = '</br><div style="text-align: center;"><div style="width: 4.5em; text" class="matchIcon  large shadow"><i style="color: black;"><img alt="" width="16px" height="12px" src="https://statsxente.com/MZ1/View/Images/diff_elo.png"> '
                    newT += elo_data['elo_variation'].toFixed(2) + '</i></div></br></br>'
                    newT += '<select id="catSelect" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; border-color: ' + GM_getValue("bg_native") + '; color: ' + GM_getValue("color_native")
                    newT += '; font-family: Roboto; font-weight: bold; font-size: revert;">'
                    for (let i = 0; i < cats_temp.length; i++) {
                        let tmp = ""
                        if (cats_elo[elo_data['elo_category']] === cats_temp[i]) {
                            tmp = "selected"
                        }
                        newT += "<option value='" + cats_temp[i] + "' " + tmp + ">" + cats_temp[i] + "</option>"
                    }
                    let tid = ""; let tid1 = "";
                    getDeviceFormat()
                    if (window.stx_device !== "computer") {
                        let ps = document.querySelectorAll('p.responsive-show');
                        let as_ = ps[0].querySelectorAll('a');

                        let urlObj = new URL("https://www.managerzone.com/" + as_[0].getAttribute("href"));
                        let params = new URLSearchParams(urlObj.search);
                        tid = params.get('tid');

                        urlObj = new URL("https://www.managerzone.com/" + as_[1].getAttribute("href"));
                        params = new URLSearchParams(urlObj.search);
                        tid1 = params.get('tid');

                    }

                    newT += '</select>  <button class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold;'
                    newT += 'font-size:revert; width:9em; padding: 5px 3px;" id="eloCompareButton"><i class="bi bi-graph-up" style="font-style:normal;"> ELO Compare</i></button>'
                    newT += "</br> </br>"
                    if (window.stx_device !== "computer") {
                        newT += '<button id="spy_' + tid + '" class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold;font-size:revert; width:7em; padding: 2px 2px;">'
                        newT += '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-incognito" viewBox="0 0 16 16">'
                        newT += '<path fill-rule="evenodd" d="m4.736 1.968-.892 3.269-.014.058C2.113 5.568 1 6.006 1 6.5 1 7.328 4.134 8 8 8s7-.672 7-1.5c0-.494-1.113-.932-2.83-1.205l-.014-.058-.892-3.27c-.146-.533-.698-.849-1.239-.734C9.411 1.363 8.62 1.5 8 1.5s-1.411-.136-2.025-.267c-.541-.115-1.093.2-1.239.735m.015 3.867a.25.25 0 0 1 .274-.224c.9.092 1.91.143 2.975.143a30 30 0 0 0 2.975-.143.25.25 0 0 1 .05.498c-.918.093-1.944.145-3.025.145s-2.107-.052-3.025-.145a.25.25 0 0 1-.224-.274M3.5 10h2a.5.5 0 0 1 .5.5v1a1.5 1.5 0 0 1-3 0v-1a.5.5 0 0 1 .5-.5m-1.5.5q.001-.264.085-.5H2a.5.5 0 0 1 0-1h3.5a1.5 1.5 0 0 1 1.488 1.312 3.5 3.5 0 0 1 2.024 0A1.5 1.5 0 0 1 10.5 9H14a.5.5 0 0 1 0 1h-.085q.084.236.085.5v1a2.5 2.5 0 0 1-5 0v-.14l-.21-.07a2.5 2.5 0 0 0-1.58 0l-.21.07v.14a2.5 2.5 0 0 1-5 0zm8.5-.5h2a.5.5 0 0 1 .5.5v1a1.5 1.5 0 0 1-3 0v-1a.5.5 0 0 1 .5-.5"/></svg>'
                        newT += ' Home</button>'



                        newT += ' <button id="spy_' + tid1 + '" class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold;font-size:revert; width:7em; padding: 2px 2px;">'
                        newT += '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-incognito" viewBox="0 0 16 16">'
                        newT += '<path fill-rule="evenodd" d="m4.736 1.968-.892 3.269-.014.058C2.113 5.568 1 6.006 1 6.5 1 7.328 4.134 8 8 8s7-.672 7-1.5c0-.494-1.113-.932-2.83-1.205l-.014-.058-.892-3.27c-.146-.533-.698-.849-1.239-.734C9.411 1.363 8.62 1.5 8 1.5s-1.411-.136-2.025-.267c-.541-.115-1.093.2-1.239.735m.015 3.867a.25.25 0 0 1 .274-.224c.9.092 1.91.143 2.975.143a30 30 0 0 0 2.975-.143.25.25 0 0 1 .05.498c-.918.093-1.944.145-3.025.145s-2.107-.052-3.025-.145a.25.25 0 0 1-.224-.274M3.5 10h2a.5.5 0 0 1 .5.5v1a1.5 1.5 0 0 1-3 0v-1a.5.5 0 0 1 .5-.5m-1.5.5q.001-.264.085-.5H2a.5.5 0 0 1 0-1h3.5a1.5 1.5 0 0 1 1.488 1.312 3.5 3.5 0 0 1 2.024 0A1.5 1.5 0 0 1 10.5 9H14a.5.5 0 0 1 0 1h-.085q.084.236.085.5v1a2.5 2.5 0 0 1-5 0v-.14l-.21-.07a2.5 2.5 0 0 0-1.58 0l-.21.07v.14a2.5 2.5 0 0 1-5 0zm8.5-.5h2a.5.5 0 0 1 .5.5v1a1.5 1.5 0 0 1-3 0v-1a.5.5 0 0 1 .5-.5"/></svg>'
                        newT += ' Away</button>'
                    }



                    document.getElementById("match-tactic-facts-wrapper").insertAdjacentHTML('afterbegin', newT);

                    if (window.stx_device !== "computer") {
                        (function (currentId, lang) {
                            document.getElementById("spy_" + currentId).addEventListener('click', function () {
                                let urlParamsAux = new URLSearchParams(window.location.search);
                                let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?tamper=yes&graph=spyTactic&tolerance=25&limit=100&match_id=" + urlParamsAux.get('mid') + "&team_id=" + currentId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency");
                                openWindow(link, 0.95, 1.25);
                            });
                        })(tid, window.lang);

                        (function (currentId, lang) {
                            document.getElementById("spy_" + currentId).addEventListener('click', function () {
                                let urlParamsAux = new URLSearchParams(window.location.search);
                                let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?tamper=yes&graph=spyTactic&tolerance=25&limit=100&match_id=" + urlParamsAux.get('mid') + "&team_id=" + currentId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency");
                                openWindow(link, 0.95, 1.25);
                            });
                        })(tid1, window.lang);

                    }

                    document.getElementById("eloCompareButton").addEventListener('click', function () {
                        let keyRedirect = "elo_compare"
                        if (elo_data['elo_category'].includes("national_team")) {
                            keyRedirect = "elo_compare_nt"
                        }

                        let url = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=" + keyRedirect + "&lang=" + window.lang
                            + "&category=" + document.getElementById("catSelect").value + "&sport=" + window.sport
                        let contenedor = document.getElementById('match-info-wrapper');
                        let links = contenedor.querySelectorAll('a');
                        let cont = 0;
                        links.forEach(link => {
                            if ((link.href.includes('tid=')) && (cont < 2)) {
                                let urlParams = new URLSearchParams(link.href);
                                let team_id = urlParams.get("tid")
                                url += "&team_name" + cont + "=" + encodeURIComponent(link.innerText) + "&team_id" + cont + "=" + team_id
                                cont++
                            }
                        });

                        openWindow(url, 0.95, 1.25);

                    });



                }
            });

        } else {

            let newT = '</br><div style="text-align: center;"><div style="width: 4.5em; display:none;" class="matchIcon  large shadow"><i style="color: black;"><img alt="" width="16px" height="12px" src="https://statsxente.com/MZ1/View/Images/diff_elo.png"> '
            newT += '0</i></div>'
            newT += '<select id="catSelect" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; border-color: ' + GM_getValue("bg_native") + '; color: ' + GM_getValue("color_native")
            newT += '; font-family: Roboto; font-weight: bold; font-size: revert;">'
            for (let i = 0; i < cats_temp.length; i++) {
                let tmp = ""
                newT += "<option value='" + cats_temp[i] + "' " + tmp + ">" + cats_temp[i] + "</option>"
            }
            newT += '</select>  <button class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold;'
            newT += 'font-size:revert; width:9em; padding: 5px 3px;" id="eloCompareButton"><i class="bi bi-graph-up" style="font-style:normal;"> ELO Compare</i></button>'
            document.getElementById("match-tactic-facts-wrapper").insertAdjacentHTML('afterbegin', newT);



            document.getElementById("eloCompareButton").addEventListener('click', function () {
                let contenedor = document.getElementById('match-info-wrapper');
                let imgs = contenedor.querySelectorAll('img');
                let flag = false
                for (const img of imgs) {
                    if (img.outerHTML.includes("nocache-936/img/flags/64/mz.png")) {
                        flag = true;
                        break;
                    }

                }

                let keyRedirect = "elo_compare"
                if (flag) {
                    keyRedirect = "elo_compare_nt"
                }
                let url = "https://statsxente.com/MZ1/Functions/graphLoader.php?graph=" + keyRedirect + "&lang=" + window.lang
                    + "&category=" + document.getElementById("catSelect").value + "&sport=" + window.sport

                let links = contenedor.querySelectorAll('a');
                let cont = 0;
                links.forEach(link => {
                    if ((link.href.includes('tid=')) && (cont < 2)) {
                        let urlParams = new URLSearchParams(link.href);
                        let team_id = urlParams.get("tid")
                        url += "&team_name" + cont + "=" + encodeURIComponent(link.innerText) + "&team_id" + cont + "=" + team_id
                        cont++
                    }
                });

                openWindow(url, 0.95, 1.25);

            });





        }





        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_teams.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport + linkIds,
            headers: {
                "Content-Type": "application/json"
            },
            onload: function (response) {

                let jsonResponse = JSON.parse(response.responseText);
                const divs = document.querySelectorAll('div');
                const divsConAltura15px = Array.from(divs).filter(div => {
                    const computedStyle = window.getComputedStyle(div);
                    return computedStyle.height === '15px' && div.innerHTML === "";
                });


                for (let m = 0; m < 2; m++) {

                    let aux = teams_[m]['team_id']

                    let top = "TOP 11"

                    if (window.sport === "hockey") {
                        top = "TOP 21"
                    }

                    let teamTable = '<div style="display: flex;flex-direction: column;justify-content: center;align-items: center;flex-wrap: wrap;max-height: 100%;">'

                    if (window.sport === "soccer") {
                        teamTable += '<button id="spy_' + aux + '" class="btn-save" style="color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native") + '; font-family: \'Roboto\'; font-weight:bold;font-size:revert; width:7em; padding: 2px 2px;">'
                        teamTable += '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-incognito" viewBox="0 0 16 16">'
                        teamTable += '<path fill-rule="evenodd" d="m4.736 1.968-.892 3.269-.014.058C2.113 5.568 1 6.006 1 6.5 1 7.328 4.134 8 8 8s7-.672 7-1.5c0-.494-1.113-.932-2.83-1.205l-.014-.058-.892-3.27c-.146-.533-.698-.849-1.239-.734C9.411 1.363 8.62 1.5 8 1.5s-1.411-.136-2.025-.267c-.541-.115-1.093.2-1.239.735m.015 3.867a.25.25 0 0 1 .274-.224c.9.092 1.91.143 2.975.143a30 30 0 0 0 2.975-.143.25.25 0 0 1 .05.498c-.918.093-1.944.145-3.025.145s-2.107-.052-3.025-.145a.25.25 0 0 1-.224-.274M3.5 10h2a.5.5 0 0 1 .5.5v1a1.5 1.5 0 0 1-3 0v-1a.5.5 0 0 1 .5-.5m-1.5.5q.001-.264.085-.5H2a.5.5 0 0 1 0-1h3.5a1.5 1.5 0 0 1 1.488 1.312 3.5 3.5 0 0 1 2.024 0A1.5 1.5 0 0 1 10.5 9H14a.5.5 0 0 1 0 1h-.085q.084.236.085.5v1a2.5 2.5 0 0 1-5 0v-.14l-.21-.07a2.5 2.5 0 0 0-1.58 0l-.21.07v.14a2.5 2.5 0 0 1-5 0zm8.5-.5h2a.5.5 0 0 1 .5.5v1a1.5 1.5 0 0 1-3 0v-1a.5.5 0 0 1 .5-.5"/></svg> Spy Tactic</button>'

                    }


                    teamTable += '<table class="matchValuesTable"><thead><tr>'
                    teamTable += '<th id=thTransparent' + m + ' style="background-color:transparent; border:0;"></th>'
                    teamTable += '<th style="border-top-left-radius: 5px;">Value</th><th>LM Value</th>'
                    teamTable += '<th >' + top + '</th><th style="border-top-right-radius: 5px;">ELO</th></tr></thead><tbody>'
                    let valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor']))
                    let valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSenior']))
                    let valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11']))
                    let elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo']))
                    teamTable += '<tr><th style="border-top-left-radius: 5px;">Senior</th><td>' + valor + '</td><td>' + valorLM + '</td><td>' + valor11 + '</td><td style="border-right:1px solid ' + GM_getValue("bg_native") + ';">' + elo + '</td></tr>'

                    valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor23']))
                    valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSUB23']))
                    valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11_23']))
                    elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo23']))
                    teamTable += '<tr><th>U23</th><td>' + valor + '</td><td>' + valorLM + '</td><td>' + valor11 + '</td><td style="border-right:1px solid ' + GM_getValue("bg_native") + ';">' + elo + '</td></tr>'


                    valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor21']))
                    valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSUB21']))
                    valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11_21']))
                    elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo21']))
                    teamTable += '<tr><th>U21</th><td>' + valor + '</td><td>' + valorLM + '</td><td>' + valor11 + '</td><td style="border-right:1px solid ' + GM_getValue("bg_native") + ';">' + elo + '</td></tr>'

                    valor = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor18']))
                    valorLM = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valorUPSUB18']))
                    valor11 = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['valor11_18']))
                    elo = new Intl.NumberFormat(window.userLocal).format(Math.round(jsonResponse[aux]['elo18']))
                    teamTable += '<tr><th style="border-bottom-left-radius: 5px;">U18</th><td style="border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valor + '</td>'
                    teamTable += '<td style="border-bottom:1px solid ' + GM_getValue("bg_native") + ';">' + valorLM + '</td>'
                    teamTable += '<td style="border-bottom:1px solid ' + GM_getValue("bg_native") + ';;">' + valor11 + '</td>'
                    teamTable += '<td style="border-radius: 0 0 10px 0; border-bottom:1px solid ' + GM_getValue("bg_native") + '; border-right:1px solid ' + GM_getValue("bg_native") + ';">' + elo + '</td></tr>'


                    teamTable += '</tbody></table></div>'

                    divsConAltura15px[m].insertAdjacentHTML('afterend', teamTable);
                    if (window.sport === "soccer") {
                        (function (currentId, lang) {
                            document.getElementById("spy_" + currentId).addEventListener('click', function () {
                                let urlParamsAux = new URLSearchParams(window.location.search);
                                let link = "https://statsxente.com/MZ1/Functions/graphLoader.php?tamper=yes&graph=spyTactic&tolerance=25&limit=100&match_id=" + urlParamsAux.get('mid') + "&team_id=" + currentId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency");
                                openWindow(link, 0.95, 1.25);
                            });
                        })(aux, window.lang);


                    }

                }


                const thElements = document.querySelectorAll('table.matchValuesTable th');

                // Cambia el color de fondo de cada <th>
                thElements.forEach(th => {
                    th.style.backgroundColor = GM_getValue("bg_native");
                    th.style.color = GM_getValue("color_native");

                });
                document.getElementById("thTransparent0").style.backgroundColor = "transparent";
                document.getElementById("thTransparent1").style.backgroundColor = "transparent";




            }
        });




        if (elems.length) {
            for (let x = 0; x < 2; x++) {
                let linkIds = ""
                let contIds = 0;
                let tabla = elems[x]
                let filas = tabla.getElementsByTagName("tr");
                let fila = filas[1];

                for (let i = 2; i < filas.length - 1; i++) {

                    fila = filas[i];
                    let tds = fila.getElementsByTagName("td");
                    let as_ = tds[2].getElementsByTagName("a");
                    let urlObj = new URL("https://www.managerzone.com/" + as_[0].getAttribute("href"));
                    let params = new URLSearchParams(urlObj.search);
                    let pid = params.get('pid');

                    linkIds += "&id" + contIds + "=" + pid
                    contIds++;
                }

                let link = "https://statsxente.com/MZ1/Functions/tamper_check_stats_player.php?sport=" + window.sport + linkIds
                teams_[x]["inserted"] = await fetchExistPlayers(link);

            }





            elems = document.getElementsByClassName("hitlist " + window.sport + " statsLite marker tablesorter");
            for (let x = 0; x < 2; x++) {





                if (teams_[x]['inserted']['total'] > 0) {
                    let tabla = elems[x]
                    let firstTrThead = tabla.querySelector('thead td');
                    let currentColspan = firstTrThead.getAttribute('colspan');
                    currentColspan = parseInt(currentColspan, 10) + 1;
                    firstTrThead.setAttribute('colspan', currentColspan);
                    let secondTrThead = tabla.querySelector('thead tr:nth-of-type(2)')
                    let newTd = document.createElement('td');
                    newTd.textContent = '';
                    secondTrThead.appendChild(newTd);
                    let filas = tabla.getElementsByTagName("tr");
                    let dato = document.createElement("td");
                    let tfoot = tabla.querySelector("tfoot");
                    let primeraFilaTfoot = tfoot.querySelector("tr");
                    let primerTDTfoot = primeraFilaTfoot.querySelector("td");
                    primerTDTfoot.setAttribute("colspan", "9");

                    let elems2 = document.getElementsByClassName("listHeadColor");
                    let lista = elems2[0]

                    let nuevoElementoDD = document.createElement("dd");
                    nuevoElementoDD.textContent = "Nuevo elemento";
                    nuevoElementoDD.className = "c6"
                    lista.appendChild(nuevoElementoDD);

                    for (let i = 2; i < filas.length - 1; i++) {
                        let fila = filas[i];

                        let tds = fila.getElementsByTagName("td");
                        let as_ = tds[2].getElementsByTagName("a");
                        let urlObj = new URL("https://www.managerzone.com/" + as_[0].getAttribute("href"));
                        let params = new URLSearchParams(urlObj.search);
                        let pid = params.get('pid');


                        if (teams_[x]['inserted'][pid] === "yes") {
                            dato = document.createElement("td");
                            //aa

                            dato.innerHTML = "<img alt='' src='https://statsxente.com/MZ1/View/Images/main_icon.png' width='20px' height='20px' id='but" + pid + "' style='cursor:pointer;'/>"
                            fila.appendChild(dato);


                            (function (currentId, currentTeamId, currentSport, lang, team_name, player_name) {
                                document.getElementById("but" + currentId).addEventListener('click', function () {

                                    let link = "https://statsxente.com/MZ1/Functions/tamper_player_stats.php?sport=" + currentSport
                                        + "&player_id=" + currentId + "&team_id=" + currentTeamId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency") +
                                        "&team_name=" + encodeURIComponent(team_name) + "&player_name=" + encodeURIComponent(player_name)
                                    openWindow(link, 0.95, 1.25);
                                });
                            })(pid, teams_[x]['team_id'], window.sport, window.lang, teams_[x]['team_name'], as_[0].innerHTML);


                        } else {
                            dato = document.createElement("td");
                            fila.appendChild(dato);
                        }
                    }
                }
            }

        }


    }
    function insertDataOnStatsTable(class_, tablaOriginal, title, home, away) {
        let filas = tablaOriginal.getElementsByTagName('tr');

        if (filas.length > 0) {
            // clonar la última fila

            let ultimaFila = filas[filas.length - 1];
            let nuevaFila = ultimaFila.cloneNode(true);
            nuevaFila.className = "";
            nuevaFila.classList.add(class_);
            let celdas = nuevaFila.getElementsByTagName('td');
            if (celdas.length >= 3) {
                celdas[0].innerHTML = '<img alt="" src="https://statsxente.com/MZ1/View/Images/main_icon.png" style="width:15px;height:15px;"> ' + title;
                celdas[1].innerHTML = home;
                celdas[2].innerHTML = away;
            }
            let tbody = tablaOriginal.querySelector('tbody');
            (tbody || tablaOriginal).appendChild(nuevaFila);




        }


    }
    //Players page
    async function playersPage() {
        let ownTMPlayersCont=0;
        let currentPlayerIds=[]
        let colors = ['Goalkeeper_hockey', 'Defender_hockey', 'Center', 'Wing_hockey', 'None',];
        if (window.sport === "soccer") {
            colors = ['Goalkeeper', 'Defender', 'Midfielder', 'Striker', 'Wing', 'None',];
        }
        const blob = new Blob([workerCode], { type: "application/javascript" });
        const workerURL = URL.createObjectURL(blob);
        const worker = new Worker(workerURL);
        const tacticsList = [];
        const sport = window.sport
        const elementos = Array.from(document.getElementsByClassName('playerContainer')).map((el) => {
            const playerId = el.querySelector('.player_id_span').textContent.trim();
            const age = el.querySelector('.dg_playerview_info table td').textContent.split(':')[1].trim();
            const skills = Array.from(el.querySelectorAll('.skills-container .skillval')).map(skill => {
                const cleanedText = skill.textContent.trim().replace(/[()]/g, ''); // Reemplaza ( y ) con ''
                return parseInt(cleanedText, 10);
            });

            let tactics

            if (sport === "soccer") {

                tactics = Array.from(el.querySelectorAll('.player_tactic.gradientSunriseIcon'))
                    .map(t => ({
                        name: t.textContent.split('(')[0].trim(),
                        line: t.textContent.split('(')[1].split(')')[0].trim(),
                    }))
                    .filter((value, index, self) => {
                        const tacticString = `${value.name}-${value.line}`;
                        return self.findIndex(t => `${t.name}-${t.line}` === tacticString) === index;
                    });



            } else {


                tactics = Array.from(el.querySelectorAll('.player_tactic.gradientSunriseIcon'))
                    .map(t => {
                        const textContent = t.textContent.trim();
                        const [namePart, linePart] = textContent.split('(');

                        const name = namePart.trim();
                        let line = '';

                        if (linePart) {
                            line = linePart.replace(')', '').trim();
                            if (line.includes(':')) {
                                line = line.split(':')[0].trim();
                            } else {
                                gk_line = line
                            }
                        }


                        return { name, line };
                    })
                    .filter((value, index, self) => {
                        const tacticString = `${value.name}-${value.line}`;
                        return self.findIndex(t => `${t.name}-${t.line}` === tacticString) === index;
                    });

            }





            tactics.forEach(tactic => {
                tacticsList.push(tactic.name);
            });

            return { id: playerId, age, skills, tactics };
        });
        let skillsNames = Array.from(document.querySelectorAll('.player_skills .clippable')).map(el => el.textContent.trim()).filter((value, index, self) => self.indexOf(value) === index);
        if (skillsNames.length === 0) {
            skillsNames = Array.from(document.querySelectorAll('.skill_name'))
                .map(el => el.querySelector("span")?.textContent.trim())
                .filter(Boolean)
                .filter((value, index, self) => self.indexOf(value) === index);
        }
        let flagStats = true
        let urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('tid')) {
            flagStats = false

        }

        if (flagStats) {
            let team_id
            if (window.sport === "soccer") {

                if ((GM_getValue("soccer_team_id") === undefined) || (GM_getValue("soccer_team_id") === "")) {
                    let div_player = document.getElementById("thePlayers_0")
                    let h2s = div_player.getElementsByTagName("h2");
                    let as = h2s[0].getElementsByTagName("a")
                    let urlObj = new URL("https://www.managerzone.com/" + as[0].getAttribute("href"));
                    let params = new URLSearchParams(urlObj.search);
                    let tid = params.get('tid');
                    GM_setValue("soccer_team_id", tid)
                }


                team_id = GM_getValue("soccer_team_id")
            } else {
                if ((GM_getValue("hockey_team_id") === undefined) || (GM_getValue("hockey_team_id") === "")) {
                    let div_player = document.getElementById("thePlayers_0")
                    let h2s = div_player.getElementsByTagName("h2");
                    let as = h2s[0].getElementsByTagName("a")
                    let urlObj = new URL("https://www.managerzone.com/" + as[0].getAttribute("href"));
                    let params = new URLSearchParams(urlObj.search);
                    let tid = params.get('tid');
                    GM_setValue("hockey_team_id", tid)
                }
                team_id = GM_getValue("hockey_team_id")
            }
            let elementos1 = document.getElementsByClassName('playerContainer');
            for (let i = 0; i < elementos1.length; i++) {



                let ids = elementos1[i].getElementsByClassName('player_id_span');
                currentPlayerIds.push(ids[0].textContent)
                let playerName = elementos1[i].querySelector('.player_name').textContent
                let elementos_ = elementos1[i].getElementsByClassName('p_sublinks');
                const exists = !!elementos1[i].querySelector('a[href*="/?p=transfer&sub=players&u"]');
                if(exists){
                    ownTMPlayers.set(ids[0].textContent,"on_tm")
                    ownTMPlayersCont++;
                }



                let txt = '<span id=but' + ids[0].textContent + ' class="player_icon_placeholder"><a href="#" onclick="return false"'
                txt += 'title="Stats Xente" class="player_icon"><span class="player_icon_wrapper">'
                txt += '<span class="player_icon_image" style="background-image: url(\'https://www.statsxente.com/MZ1/View/Images/main_icon_mini.png\'); width: 21px; height: 18px; background-size: auto;'
                txt += 'z-index: 0;"></span><span class="player_icon_text"></span></span></a></span>'

                let color = "#AD4039"
                if (notes.has(ids[0].textContent)) {
                    color = "#4c9f34"
                }
                txt += `<span id="but_stx_notes_${ids[0].textContent}" class="player_icon_placeholder bid_button" style='padding-left:0.25em; cursor:pointer;"'>
                    <a class="player_icon"><span class="player_icon_wrapper">
                <span class="fa-stack">
                     <i id="icon_stx_notes_${ids[0].textContent}" class="fa-duotone fa-note-sticky compare-icon" style="color: ${color};"></i>
                    </span>
                    <span class="player_icon_text"></span></span></a></span>`
                if (GM_getValue("playerPrice")) {
                    txt +=`<span id="but_stx_prices_${ids[0].textContent}" class="player_icon_placeholder bid_button" style='padding-left:0.25em; cursor:pointer;'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i class="fa-duotone fa-circle-dollar compare-icon" style="color: ${color};"></i>
</span>
<span class="player_icon_text"></span></span></a></span>`
                }


                const spanShare = elementos1[i].querySelector('span.player_icon_placeholder.player_share_skills');
                let player_span = elementos1[i].querySelector('.player_name')
                if(exists){
                    player_span.dataset.market = "on_tm";
                }
                if ((GM_getValue("positionsColors")) && (spanShare !== null)) {
                    let pos = playerPositions.get(ids[0].textContent);
                    let c = playerPosColors.get(pos)
                    let abv = positionsAbrev.get(pos)
                    if ((abv === "No" || abv === "None" || abv === undefined || abv === "undefined")) {
                        c = "#878686"
                        abv = "No"
                    }
                    txt += `<span class="player_icon_placeholder"><div id='csw' data-id="${ids[0].textContent}">
  <div id="ctrigger"><div class="swatch" id="csel" style="background:${c};">${abv} <i class="bi bi-caret-down-fill"></i></div></div>
  <div id="cdropdown"></div>
</div><span>`

                    if (pos !== undefined) {
                        player_span.style.borderRadius = "3px";
                        player_span.style.backgroundColor = playerPosColors.get(pos);
                        player_span.dataset.pos = pos;
                        if (GM_getValue("positionsColorsBG")) {
                            let color = playerPosColors.get(pos);
                            let alpha = parseInt(color.slice(7, 9), 16);
                            alpha = Math.max(0, Math.floor(alpha * bg_transp));
                            let newAlpha = alpha.toString(16).padStart(2, '0');
                            elementos1[i].style.backgroundColor = color.slice(0, 7) + newAlpha
                        }
                    }

                }







                let index = 0
                if (window.stx_device !== "computer") { index = 1 }
                elementos_[index].innerHTML += txt;






                if ((GM_getValue("positionsColors")) && (spanShare !== null)) {
                    let csw = document.querySelector('[data-id="' + ids[0].textContent + '"]');
                    const dd = csw.querySelector('[id="cdropdown"]');
                    const trigger = csw.querySelector('[id="ctrigger"]');
                    const sel = csw.querySelector('.swatch');
                    let current = sel.style.background;
                    colors.forEach(c => {
                        const el = document.createElement('div');
                        el.className = 'coption' + (playerPosColors.get(c) === current ? ' selected' : '');
                        if (c === "None") {
                            el.style.background = "#878686"
                        } else {
                            el.style.background = playerPosColors.get(c);
                        }
                        let abrev = ""
                        if ((positionsAbrev.get(c) === "None" || positionsAbrev.get(c) === undefined || positionsAbrev.get(c) === "undefined")) {
                            abrev = "X"
                        } else {
                            abrev = positionsAbrev.get(c)
                        }
                        el.textContent = abrev
                        el.id = c;
                        el.style.textAlign = "center";
                        el.addEventListener('click', () => {
                            let abv = positionsAbrev.get(c)
                            current = playerPosColors.get(c);
                            //sel.style.background = playerPosColors.get(c);
                            if (c === "None") {
                                sel.style.background = "#878686"
                            } else {
                                sel.style.background = playerPosColors.get(c);
                            }
                            sel.innerHTML = abv + ' <i class="bi bi-caret-down-fill"></i>'
                            dd.querySelectorAll('.coption').forEach(o => o.classList.remove('selected'));
                            el.classList.add('selected');
                            dd.classList.remove('open');
                            playerPositions.set(ids[0].textContent, el.id)
                            player_span.style.backgroundColor = playerPosColors.get(el.id);
                            if (GM_getValue("positionsColorsBG")) {
                                let color = playerPosColors.get(el.id);
                                let alpha = parseInt(color.slice(7, 9), 16);
                                alpha = Math.max(0, Math.floor(alpha * bg_transp));
                                let newAlpha = alpha.toString(16).padStart(2, '0');
                                elementos1[i].style.backgroundColor = color.slice(0, 7) + newAlpha
                            }
                            GM_setValue("playersPositions", JSON.stringify([...playerPositions]));
                        });
                        dd.appendChild(el);
                    });


                    const el = document.createElement('div');
                    el.className = 'coption'
                    el.textContent = "X"
                    el.style.color="red"
                    el.id = "delete";
                    el.style.textAlign = "center";
                    dd.appendChild(el);

                    el.addEventListener('click', () => {
                        playerPositions.delete(ids[0].textContent)
                        GM_setValue("playersPositions", JSON.stringify([...playerPositions]));
                        sel.style.background = "#878686"
                        sel.innerHTML = 'No <i class="bi bi-caret-down-fill"></i>'
                        player_span.style.backgroundColor = "transparent"
                        if (GM_getValue("positionsColorsBG")) {
                            elementos1[i].style.backgroundColor = "transparent"
                        }
                        dd.classList.remove('open');
                    });

                    trigger.addEventListener('click', e => {
                        e.stopPropagation();
                        document.querySelectorAll('.cdropdown').forEach(d => {
                            if (d !== dd) d.classList.remove('open');
                        });
                        dd.classList.toggle('open');
                    });
                }



                (function (currentId, currentTeamId, currentSport, lang, team_name, player_name) {
                    document.getElementById("but" + currentId).addEventListener('click', function () {
                        let link = "https://statsxente.com/MZ1/Functions/tamper_player_stats.php?sport=" + currentSport
                            + "&player_id=" + currentId + "&team_id=" + currentTeamId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency") +
                            "&team_name=" + encodeURIComponent(team_name) + "&player_name=" + encodeURIComponent(player_name)
                        openWindow(link, 0.95, 1.25);
                    });
                })(ids[0].textContent, team_id, window.sport, window.lang, "[undefined]", playerName);

                document.getElementById("but_stx_notes_"+ids[0].textContent).addEventListener('click', async function () {
                    let enlace1 = elementos1[i].querySelector('img[src*="/img/flags/"]');
                    let country = enlace1.getAttribute('src').match(/([a-z]{2})\.png$/i)[1];
                    injectPlayerNoteModal(ids[0].textContent, elementos1[i].querySelector('.player_name').textContent,country)
                });

                if (GM_getValue("playerPrice")) {
                    document.getElementById("but_stx_prices_"+ids[0].textContent).addEventListener('click', function () {
                        const spans = [...elementos1[i].getElementsByClassName('skillval')].filter(el => el.classList.length === 1)
                        let textos = [];
                        if(window.sport=="soccer"){
                            for (let i = 0; i < 12; i++) {
                                let span=spans[i].querySelector("span")
                                textos.push(span.textContent.trim());
                            }
                        }else{
                            for (let i = 1; i < 11; i++) {
                                let span=spans[i].querySelector("span")
                                textos.push(span.textContent.trim());
                            }

                        }
                        let resultado = textos.join(',');

                        let url="https://statsxente.com/MZ1/View/marketPriceAnalysis.php?currency=" + GM_getValue("currency","EUR")+"&l="+window.lang+"&sport="
                            +window.sport+"&distance="+GM_getValue("marketDistance","3")+"&skills="+resultado
                        openWindow(url, 0.95, 1.25);
                    });

                }




            }
        }

        if (sport === "soccer") {
            skillsNames.pop();
            //GK Line detect
            const playerImages = document.querySelectorAll('.player-image');
            const elementWithGK1 = Array.from(playerImages).find(el => {
                return el.innerHTML.includes('gk=1');
            });



            let tactics1 = elementWithGK1.parentNode.getElementsByClassName("player_tactic gradientSunriseIcon")
            let ini = tactics1[0].textContent.indexOf('(');
            let fin = tactics1[0].textContent.indexOf(')');
            gk_line = tactics1[0].textContent.substring(ini + 2, fin - 1);


        }
        worker.postMessage({ elementos, sport, skillsNames, tacticsList, flagStats });
        worker.onmessage = function (e) {
            const players = e.data.players
            const lines = e.data.lines
            const tacticsList = e.data.tacticsList
            const skillsNames = e.data.skillsNames

            su_line = e.data.su_line

            if (su_line === "") {
                su_line = "unsetted"
            }

            const container = document.getElementById("squad-search-toggle");
            if (!document.getElementById("containerTactics")) {
                let contenidoNuevo = "<div id='containerTactics' style='background-color: #e3e3e3; margin: 0 auto; text-align:center;'></br>";
                contenidoNuevo += "<div id=selectDiv>Choose Tactic: <select id=tactics_select>";
                contenidoNuevo += "<option value='All Team' selected>All Team</option>";
                for (let x = 0; x < tacticsList.length; x++) {
                    let selected = "";
                    contenidoNuevo += `<option ${selected} value='${tacticsList[x]}'>${tacticsList[x]}</option>`;
                }

                contenidoNuevo += "</select></div></br><div id=divMenu></div></center></div>";
                container.innerHTML = contenidoNuevo + container.innerHTML;

                document.getElementById("tactics_select").addEventListener('change', function () {
                    const selectedTactic = this.value;
                    document.getElementById("divMenu").innerHTML = ""
                    skillDistrib(selectedTactic, players, lines, skillsNames, gk_line, su_line);
                });

                skillDistrib("All Team", players, lines, skillsNames, gk_line, su_line);


            }
            maximizationsPlayersPage()



        };

        //DELETE SOLD/FIRED/SWAPED PLAYERS
        let toDelete=false
        currentPlayerIds.forEach(id => {
            filtered.delete(id)
        });
        filtered.forEach((value, key) => {
            toDelete=true
            playerPositions.delete(key)
        });
        if(toDelete){
            GM_setValue("playersPositions", JSON.stringify([...playerPositions]));
        }
        if(ownTMPlayersCont==0){
            GM_setValue("ownTMPlayers"+ window.sport,"[]");
        }else{
            GM_setValue("ownTMPlayers"+ window.sport, JSON.stringify([...ownTMPlayers]));
        }
    }
    async function maximizationsPlayersPage() {
        let elementos1 = document.getElementsByClassName('weeklyReportBox weeklyReportBoxResponsive');
        let elementosConBall = Array.from(elementos1).filter(el => el.innerHTML.includes('ball') && el.innerHTML.includes('improvement'));
        for (let i = 0; i < elementosConBall.length; i++) {
            let improvementDiv = elementosConBall[i].getElementsByClassName("improvementLabel")
            let trainedSkill = elementosConBall[i].getElementsByClassName("clippable")
            let skills = elementosConBall[i].parentNode.parentNode.parentNode.parentNode.getElementsByClassName("player_skills player_skills_responsive")
            let elementosConSpan = Array.from(skills[0].getElementsByClassName("clippable")).filter(el => el.innerText.includes(trainedSkill[0].innerText));
            if (elementosConSpan.length === 0) {
                elementosConSpan = Array.from(skills[0].getElementsByClassName("skill_name")).filter(el => el.innerText.includes(trainedSkill[0].innerText));
            }
            let currentTd = elementosConSpan[0].closest('td');
            if (currentTd.nextElementSibling?.nextElementSibling?.nextElementSibling?.nextElementSibling?.nextElementSibling.innerHTML.includes("maxed")) {
                improvementDiv[0].style.backgroundColor = "#db5d5d"
            }
        }
    }
    async function skillDistrib(tactic, players, lines, skills_names, gk_line, su_line) {
        let t = tactic
        let l = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
        if (window.sport === "hockey") {
            l = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
        }

        let li_t = {}
        for (let i = 0; i < lines.length; i++) {
            li_t[lines[i]] = [...l];
        }

        let no_gk_line = "Tactic -(" + gk_line + ")"
        li_t["Team"] = [...l];
        li_t["U23"] = [...l];
        li_t["U21"] = [...l];
        li_t["U18"] = [...l];
        li_t["Tactic"] = [...l];
        li_t[no_gk_line] = [...l];

        let i, j
        for (i = 0; i < players.length; i++) {
            if (players[i]['tactics'].includes(t)) {
                for (j = 0; j < players[i]['skills'].length; j++) {
                    li_t[players[i]['tacticsPosition'][t]][j] += players[i]['skills'][j]
                    li_t['Tactic'][j] += players[i]['skills'][j]
                    if (players[i]['tacticsPosition'][t] !== gk_line) {
                        li_t[no_gk_line][j] += players[i]['skills'][j]
                    }
                }
                li_t[players[i]['tacticsPosition'][t]][j] += 1
                li_t['Tactic'][j] += 1
                if (players[i]['tacticsPosition'][t] !== gk_line) {
                    li_t[no_gk_line][j] += 1
                }
            } else {

                for (let j = 0; j < players[i]['skills'].length; j++) {
                    if (players[i]['age'] <= 23) {
                        li_t['U23'][j] += players[i]['skills'][j]
                    }
                    if (players[i]['age'] <= 23) {
                        li_t['U21'][j] += players[i]['skills'][j]
                    }
                    if (players[i]['age'] <= 23) {
                        li_t['U18'][j] += players[i]['skills'][j]
                    }
                    li_t['Team'][j] += players[i]['skills'][j]
                }

                if (players[i]['age'] <= 23) {
                    li_t['U23'][li_t["U23"].length - 1] += 1
                }

                if (players[i]['age'] <= 21) {
                    li_t['U21'][li_t["U21"].length - 1] += 1
                }
                if (players[i]['age'] <= 18) {
                    li_t['U18'][li_t["U18"].length - 1] += 1
                }
                li_t['Team'][li_t["Team"].length - 1] += 1
            }
        }

        const container = document.getElementById("divMenu")
        let contenidoNuevo = "<table id=showMenu style='max-width: 100%; overflow-x: auto; display: block; width:95%;font-size:13px; margin: 0 auto; text-align:center;'><thead style='background-color:" + GM_getValue("bg_native") + "; color:" + GM_getValue("color_native") + ";'><tr>";
        contenidoNuevo += '<th style="padding:4px; margin: 0 auto; text-align:center;">Line</th>'
        for (let q = 0; q < skills_names.length; q++) {
            contenidoNuevo += '<th style="padding:4px; margin: 0 auto; text-align:center;">' + skills_names[q] + '</th>'
        }
        contenidoNuevo += '</tr></thead>';
        let l_aux = lines
        l_aux = l_aux.filter(item => item !== gk_line);
        l_aux.sort((a, b) => {
            let numA = parseInt(a.substring(1), 10);
            let numB = parseInt(b.substring(1), 10);
            return numA - numB;
        });

        l_aux.unshift(gk_line);
        l_aux.push("Tactic");
        l_aux.push(no_gk_line);

        if (window.sport === "hockey") {
            if (li_t["L4"][10] === 0) {
                let index = l_aux.indexOf('L4');
                if (index !== -1) {
                    l_aux.splice(index, 1);
                }
            }
        }

        if (t === "All Team") {
            l_aux = ["Team", "U23", "U21", "U18"]
        }
        l_aux = l_aux.filter(item => !item.includes(su_line));

        for (let w = 0; w < l_aux.length; w++) {
            let key = l_aux[w]
            if (li_t.hasOwnProperty(key)) {
                contenidoNuevo += "<tr>";
                contenidoNuevo += "<td style='padding:2px; margin: 0 auto; text-align:center;'><strong>" + key + "</strong></td>";
                for (let x = 0; x < li_t[key].length - 1; x++) {
                    contenidoNuevo += "<td style='padding:2px; margin: 0 auto; text-align:center;'>" + Math.round(li_t[key][x] / li_t[key][li_t[key].length - 1] * 100) / 100 + "</td>";
                }
                contenidoNuevo += "</tr>";
            }
        }
        contenidoNuevo += "</table>"
        if (GM_getValue("positionsColors")) {

            contenidoNuevo += "<div id='positionsFilter'>";

            contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="posAll" value="All">All</label>`;

            if (window.sport === "soccer") {
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos0" value="Goalkeeper">Goalkeeper</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos1" value="Defender">Defender</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos2" value="Midfielder">Midfielder</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos3" value="Striker">Striker</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos4" value="Wing">Wing</label>`;
            } else {
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos0" value="Goalkeeper_hockey">Goalkeeper</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos1" value="Defender_hockey">Defender</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos2" value="Center">Center</label>`;
                contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="pos4" value="Wing_hockey">Wing</label>`;
            }

            contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="posNone" value="None">Unasigned</label>`;
            contenidoNuevo += `<label><input class="statsxente" type="checkbox" id="on_tm" value="None">On Sale</label>`;
            contenidoNuevo += "</div>";


        }

        if(isCM){
            contenidoNuevo += `
  <div style="width:95%; margin:0 auto;">
    <div style="display:flex; align-items:center; gap:6px;">
      <input id="tag-input-box" type="text" placeholder="Write a tag and press Enter…" />
      <button id="show-saved-btn" title="Saved tag sets"/><img alt="" src="https://statsxente.com/MZ1/View/Images/tag.png" width="15" height="15"/></button>
      <button id="save-tag-btn" title="Save current tags" /><img alt="" src="https://statsxente.com/MZ1/View/Images/save.png" width="15" height="15"/></button>
      <button id="clear-tags"><img alt="" src="https://statsxente.com/MZ1/View/Images/clear.png" width="20" height="20"/></button>
    </div>
    <div id="saved-tags-panel" style="visibility:hidden; display:none; flex-wrap:wrap; gap:6px; margin-top:6px; padding:8px; background:#f0f4ff; border-radius:8px; border:1px solid #c0d0ff;"></div>
    <div style="display:none; visibility:hidden;" id="tag-container"></div>
  </div>
`;




            container.innerHTML += contenidoNuevo;



            document.getElementById('save-tag-btn').addEventListener('click', () => {
                const tags = getActiveTags();
                if (tags.length === 0) return;
                const sets = getSavedSets();
                tags.forEach(tag => {
                    const exists = sets.some(s => s.length === 1 && s[0] === tag);
                    if (!exists) sets.push([tag]);
                });
                saveSets(sets);
                const panel = document.getElementById('saved-tags-panel');
                panel.style.display = 'flex';
                panel.style.visibility = 'visible';
                renderSavedPanel();
            });

            document.getElementById('show-saved-btn').addEventListener('click', () => {
                const panel = document.getElementById('saved-tags-panel');
                const visible = panel.style.visibility !== 'hidden';
                if (visible) {
                    panel.style.display = 'none';
                    panel.style.visibility = 'hidden';
                } else {
                    panel.style.display = 'flex';
                    panel.style.visibility = 'visible';
                    renderSavedPanel();
                }
            });
            document.getElementById('clear-tags').addEventListener('click', () => {
                document.getElementById('tag-container').style.display = 'none';
                document.getElementById('tag-container').innerHTML = '';
                filterPlayers();
            });

            document.getElementById('tag-input-box').addEventListener('keydown', function (e) {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                const val = this.value.trim();
                if (!val) return;
                addTag(val);
                this.value = '';
                document.getElementById('tag-container').style.display = 'flex';
                document.getElementById('tag-container').style.visibility = 'visible';
            });

        }else{
            container.innerHTML += contenidoNuevo;

        }










        if (GM_getValue("positionsColors")) {
            document.getElementById("positionsFilter").addEventListener('change', (e) => {

                if (!e.target.classList.contains('statsxente')) return;
                filterPosition(e.target);

            });


        }


    }
    //Players links to stats
    async function playersPageStats() {
        let colors = ['Goalkeeper_hockey', 'Defender_hockey', 'Center', 'Wing_hockey', 'None',];
        if (window.sport === "soccer") {
            colors = ['Goalkeeper', 'Defender', 'Midfielder', 'Striker', 'Wing', 'None',];
        }
        let element = document.getElementById('thePlayers_0');
        let elementos_ = element.getElementsByClassName('p_sublinks');
        let subheaders = element.getElementsByClassName('subheader clearfix');
        let enlace = subheaders[0].querySelector('.subheader a');
        let urlObj = new URL("https://www.managerzone.com/" + enlace.getAttribute('href'));
        let params = new URLSearchParams(urlObj.search);
        let tid = params.get('tid');
        let playerName = enlace.querySelector('.player_name').textContent
        let ids = element.getElementsByClassName('player_id_span');
        let txt = '<span id=but' + ids[0].textContent + ' class="player_icon_placeholder"><a href="#" onclick="return false"'
        txt += 'title="Stats Xente" class="player_icon"><span class="player_icon_wrapper">'
        txt += '<span class="player_icon_image" style="background-image: url(\'https://www.statsxente.com/MZ1/View/Images/main_icon_mini.png\'); width: 21px; height: 18px; background-size: auto;'
        txt += 'z-index: 0;"></span><span class="player_icon_text"></span></span></a></span>'

        let color = "#AD4039"
        if (notes.has(ids[0].textContent)) {
            color = "#4c9f34"
        }


        txt+= `<span id="but_stx_notes_${ids[0].textContent}" class="player_icon_placeholder bid_button" style='padding-left:0.25em; cursor:pointer;"'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i id="icon_stx_notes_${ids[0].textContent}" class="fa-duotone fa-note-sticky compare-icon" style="color: ${color};"></i>
</span>
<span class="player_icon_text"></span></span></a></span>`
        let spansCount = [...element.getElementsByClassName('skillval')].filter(el => el.classList.length === 1)
        if ((GM_getValue("playerPrice")) &&(spansCount.length>0)) {
            txt +=`<span id="but_stx_prices_${ids[0].textContent}" class="player_icon_placeholder bid_button" style='padding-left:0.25em; cursor:pointer;'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i class="fa-duotone fa-circle-dollar compare-icon" style="color: ${color};"></i>
</span>
<span class="player_icon_text"></span></span></a></span>`
        }



        const spanShare = element.querySelector('span.player_icon_placeholder.player_share_skills');
        let player_span = enlace.querySelector('.player_name')
        if ((GM_getValue("positionsColors")) && (spanShare !== null)) {
            let pos = playerPositions.get(ids[0].textContent);
            let c = playerPosColors.get(pos)
            let abv = positionsAbrev.get(pos)
            if ((abv === "No" || abv === "None" || abv === undefined || abv === "undefined")) {
                c = "#878686"
                abv = "No"
            }

            txt += `<span class="player_icon_placeholder"><div id='csw' data-id="${ids[0].textContent}">
  <div id="ctrigger"><div class="swatch" id="csel" style="background:${c};">${abv} <i class="bi bi-caret-down-fill"></i></div></div>
  <div id="cdropdown"></div>
</div><span>`



            if (pos !== undefined) {
                player_span.style.backgroundColor = playerPosColors.get(pos); //GK
                player_span.style.borderRadius = "3px";

                if (GM_getValue("positionsColorsBG")) {
                    let color = playerPosColors.get(pos);
                    let alpha = parseInt(color.slice(7, 9), 16);
                    alpha = Math.max(0, Math.floor(alpha * bg_transp));
                    let newAlpha = alpha.toString(16).padStart(2, '0');
                    element.style.backgroundColor = color.slice(0, 7) + newAlpha
                }

            }

        }

        let index = 0
        if (window.stx_device !== "computer") {
            index = 1
        }
        elementos_[index].innerHTML += txt;

        if ((GM_getValue("positionsColors")) && (spanShare !== null)) {
            let csw = document.querySelector('[data-id="' + ids[0].textContent + '"]');
            const dd = csw.querySelector('[id="cdropdown"]');
            const trigger = csw.querySelector('[id="ctrigger"]');
            const sel = csw.querySelector('.swatch');
            let current = sel.style.background;
            colors.forEach(c => {
                const el = document.createElement('div');
                el.className = 'coption' + (playerPosColors.get(c) === current ? ' selected' : '');
                //el.style.background = playerPosColors.get(c);
                if (c === "None") {
                    el.style.background = "#878686"
                } else {
                    el.style.background = playerPosColors.get(c);
                }

                let abrev = ""
                if ((positionsAbrev.get(c) === "None" || positionsAbrev.get(c) === undefined || positionsAbrev.get(c) === "undefined")) {
                    abrev = "X"
                } else {
                    abrev = positionsAbrev.get(c)
                }
                el.textContent = abrev
                el.id = c;
                el.style.textAlign = "center";
                el.addEventListener('click', () => {
                    let abv = positionsAbrev.get(c)
                    current = playerPosColors.get(c);
                    //sel.style.background = playerPosColors.get(c);

                    if (c === "None") {
                        sel.style.background = "#878686"
                    } else {
                        sel.style.background = playerPosColors.get(c);
                    }


                    sel.innerHTML = abv + ' <i class="bi bi-caret-down-fill"></i>'
                    dd.querySelectorAll('.coption').forEach(o => o.classList.remove('selected'));
                    el.classList.add('selected');
                    dd.classList.remove('open');
                    playerPositions.set(ids[0].textContent, el.id)
                    player_span.style.backgroundColor = playerPosColors.get(el.id);
                    if (GM_getValue("positionsColorsBG")) {
                        let color = playerPosColors.get(el.id);
                        let alpha = parseInt(color.slice(7, 9), 16);
                        alpha = Math.max(0, Math.floor(alpha * bg_transp));
                        let newAlpha = alpha.toString(16).padStart(2, '0');
                        element.style.backgroundColor = color.slice(0, 7) + newAlpha
                    }
                    GM_setValue("playersPositions", JSON.stringify([...playerPositions]));
                });
                dd.appendChild(el);
            });

            const el = document.createElement('div');
            el.className = 'coption'
            el.textContent = "X"
            el.style.color="red"
            el.id = "delete";
            el.style.textAlign = "center";
            dd.appendChild(el);

            el.addEventListener('click', () => {
                playerPositions.delete(ids[0].textContent)
                GM_setValue("playersPositions", JSON.stringify([...playerPositions]));
                sel.style.background = "#878686"
                sel.innerHTML = 'No <i class="bi bi-caret-down-fill"></i>'
                player_span.style.backgroundColor = "transparent"
                if (GM_getValue("positionsColorsBG")) {
                    element.style.backgroundColor = "transparent"
                }
                dd.classList.remove('open');
            });

            trigger.addEventListener('click', e => {
                e.stopPropagation();
                document.querySelectorAll('.cdropdown').forEach(d => {
                    if (d !== dd) d.classList.remove('open');
                });
                dd.classList.toggle('open');
            });
        }




        (function (currentId, currentTeamId, currentSport, lang, team_name, player_name) {
            document.getElementById("but" + currentId).addEventListener('click', function () {
                let link = "https://statsxente.com/MZ1/Functions/tamper_player_stats.php?sport=" + currentSport
                    + "&player_id=" + currentId + "&team_id=" + currentTeamId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency") +
                    "&team_name=" + encodeURIComponent(team_name) + "&player_name=" + encodeURIComponent(player_name)
                openWindow(link, 0.95, 1.25);
            });
        })(ids[0].textContent, tid, window.sport, window.lang, "[undefined]", playerName);

        document.getElementById("but_stx_notes_"+ids[0].textContent).addEventListener('click', async function () {
            let enlace1 = element.querySelector('img[src*="/img/flags/"]');
            let country = enlace1.getAttribute('src').match(/([a-z]{2})\.png$/i)[1];
            injectPlayerNoteModal(ids[0].textContent,element.querySelector('.player_name').textContent,country)
        });


        if ((GM_getValue("playerPrice")) &&(spansCount.length>0)) {
            document.getElementById("but_stx_prices_"+ids[0].textContent).addEventListener('click', function () {
                const spans = [...element.getElementsByClassName('skillval')].filter(el => el.classList.length === 1)
                let textos = [];
                if(window.sport=="soccer"){
                    for (let i = 0; i < 12; i++) {
                        let span=spans[i].querySelector("span")
                        textos.push(span.textContent.trim());
                    }
                }else{
                    for (let i = 1; i < 11; i++) {
                        let span=spans[i].querySelector("span")
                        textos.push(span.textContent.trim());
                    }

                }
                let resultado = textos.join(',');

                let url="https://statsxente.com/MZ1/View/marketPriceAnalysis.php?currency=" + GM_getValue("currency","EUR")+"&l="+window.lang+"&sport="
                    +window.sport+"&distance="+GM_getValue("marketDistance","3")+"&skills="+resultado
                openWindow(url, 0.95, 1.25);
            });

        }

    }
    //Country ranking page
    function countryRank() {
        let table_values = ["players", "age", "value", "top11", "salary", "elo", "elo21", "lm", "lmu21"]
        let newContent = "<div style='margin: 0 auto; text-align:center;'>";
        newContent += '<label><input class="statsxente" type="checkbox" checked id="value" value="Value">Value</label>';
        if (window.sport === "soccer") {
            newContent += '<label><input class="statsxente" type="checkbox" id="top11" value="TOP 11">TOP 11</label>';
        } else {
            newContent += '<label><input class="statsxente" type="checkbox" id="top11" value="TOP 21">TOP 21</label>';
        }

        newContent += '<label><input class="statsxente" type="checkbox" id="players" value="Players">Players</label>';
        newContent += '<label><input class="statsxente" type="checkbox" id="salary" value="Salary">Salary</label>';
        newContent += '<label><input class="statsxente" type="checkbox" id="age" value="Age">Age</label>';
        newContent += '<label><input class="statsxente" type="checkbox" checked id="elo" value="Elo">ELO</label>';
        newContent += '<label><input class="statsxente" type="checkbox" checked id="elo21" value="U21 ELO">U21 ELO</label>';
        newContent += '<label><input class="statsxente" type="checkbox" checked id="lm" value="LM">LM</label>';
        newContent += '<label><input class="statsxente" type="checkbox" checked id="lmu21" value="U21 LM">U21 LM</label>';

        let contenedor = document.getElementById('countryRankTable');
        getDeviceFormat()
        if (window.stx_device !== "computer") {
            contenedor.style.overflowX = 'auto'
            contenedor.style.display = 'block'
            contenedor.style.maxWidth = '100%'
        }
        contenedor.insertAdjacentHTML('beforebegin', newContent);

        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_national_teams.php?stx_u="+GM_getValue("stx_u","")+"&currency=" + GM_getValue("currency") + "&sport=" + window.sport,
            headers: {
                "Content-Type": "application/json"
            },
            onload: function (response) {
                let data = JSON.parse(response.responseText);

                let type = 1;
                if (window.sport === "soccer") {
                    type = 2
                }
                let table = document.getElementById('countryRankTable');

                for (let i = 0; i < table.rows.length; i++) {
                    let row = table.rows[i];
                    let insertIndex = row.cells.length - 1;
                    let raw_str = row.cells[3].innerHTML
                    row.deleteCell(3);
                    let cell_name = row.cells[2]
                    if (i > 0) {
                        cell_name.innerHTML = raw_str + " " + cell_name.innerHTML
                    }
                    let index = 0;
                    let cell0 = row.insertCell(insertIndex + index);
                    index++;
                    let cell1 = row.insertCell(insertIndex + index);
                    index++;
                    let cell2 = row.insertCell(insertIndex + index);
                    index++;
                    let cell3 = row.insertCell(insertIndex + index);
                    index++;
                    let cell4 = row.insertCell(insertIndex + index);
                    index++;
                    let cell5 = row.insertCell(insertIndex + index);
                    index++;
                    let cell6 = row.insertCell(insertIndex + index);
                    index++;
                    let cell7 = row.insertCell(insertIndex + index);
                    index++;
                    let cell8 = row.insertCell(insertIndex + index);
                    index++;
                    let cell9 = row.insertCell(insertIndex + index);



                    if (i === 0) {
                        cell0.outerHTML = "<th id='players_th' style='display:none;' class='header'><a href='#'>Players</a></th>";
                        cell1.outerHTML = "<th id='age_th' class='header' style='display:none;'><a href='#'>Age</a></th>";
                        cell2.outerHTML = "<th id='value_th' class='header' style='display:table-cell;'><a href='#'>Value</a></th>";
                        cell3.outerHTML = "<th id='top11_th' class='header' style='display:none;'><a href='#'>Top11</a></th>";
                        cell4.outerHTML = "<th id='salary_th' class='header' style='display:none;'><a href='#'>Salary</a></th>";
                        cell5.outerHTML = "<th id='elo_th' class='header' style='display:table-cell;'><a href='#'>ELO</a></th>";
                        cell6.outerHTML = "<th id='elo21_th' class='header' style='display:table-cell;'><a href='#'>U21 ELO</a></th>";
                        cell7.outerHTML = "<th id='lm_th' class='header' style='display:table-cell;'><a href='#'>LM</a></th>";
                        cell8.outerHTML = "<th id='lmu21_th' class='header' style='display:table-cell;'><a href='#'>U21 LM</a></th>";
                        cell9.outerHTML = "<th id='image' class='header' style='display:table-cell;'><a href='#'></a></th>";
                    } else {
                        let ini = raw_str.indexOf("s_");
                        let fin = raw_str.indexOf(".", ini + 1);
                        let c_code = raw_str.substring(ini + 2, fin)
                        cell0.innerHTML = new Intl.NumberFormat(window.userLocal).format(Math.round(data[c_code]["numJugadores"]))
                        cell0.className = "players"
                        cell0.style.display = "none"

                        cell1.innerHTML = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(data[c_code]["edad"])
                        cell1.className = "age"
                        cell1.style.display = "none"

                        cell2.innerHTML = new Intl.NumberFormat(window.userLocal).format(Math.round(data[c_code]["valor"]))
                        cell2.className = "value"
                        cell2.style.display = "table-cell"

                        cell3.innerHTML = new Intl.NumberFormat(window.userLocal).format(Math.round(data[c_code]["valor11"]))
                        cell3.className = "top11"
                        cell3.style.display = "none"

                        cell4.innerHTML = new Intl.NumberFormat(window.userLocal).format(Math.round(data[c_code]["salario"]))
                        cell4.className = "salary"
                        cell4.style.display = "none"

                        cell5.innerHTML = new Intl.NumberFormat(window.userLocal).format(Math.round(data[c_code]["elo"]))
                        cell5.className = "elo"
                        cell5.style.display = "table-cell"

                        cell6.innerHTML = new Intl.NumberFormat(window.userLocal).format(Math.round(data[c_code]["elo21"]))
                        cell6.className = "elo21"
                        cell6.style.display = "table-cell"

                        cell7.innerHTML = new Intl.NumberFormat(window.userLocal).format(Math.round(data[c_code]["valorLM"]))
                        cell7.className = "lm"
                        cell7.style.display = "table-cell"

                        cell8.innerHTML = new Intl.NumberFormat(window.userLocal).format(Math.round(data[c_code]["valorLM21"]))
                        cell8.className = "lmu21"
                        cell8.style.display = "table-cell"

                        cell9.innerHTML = '<img alt="" style="cursor:pointer;" src="https://statsxente.com/MZ1/View/Images/calendar.png" width="20" height="20">'
                        let actual_id = "image" + i
                        cell9.id = actual_id
                        cell9.style.display = "table-cell";


                        (function (id, code, type_) {
                            document.getElementById(id).addEventListener('click', function () {
                                let link = "https://www.statsxente.com/MZ1/Graficos/graficoRachaEquipoELONT.php?tamper=yes&team_id=" + data[code]["idSenior"] +
                                    "&team_id_u21=" + data[code]["idSub21"] + "&idioma=" + window.lang + "&type=" + type_ + "&cat=SENIOR&sport=" + window.sport;
                                openWindow(link, 0.95, 1.25);
                            });
                        })(actual_id, c_code, type);
                    }
                }

                setTimeout(function () {
                    for (let f = 0; f < table_values.length; f++) {

                        (function (actual_value, f) {

                            document.getElementById(actual_value + "_th").addEventListener('click', function () {
                                if (document.getElementById(actual_value + "_th").className === "header") {
                                    document.getElementById(actual_value + "_th").className = "header headerSortDown";
                                } else {

                                    if (document.getElementById(actual_value + "_th").className === "header headerSortDown") {
                                        document.getElementById(actual_value + "_th").className = "header headerSortUp";
                                    } else {
                                        document.getElementById(actual_value + "_th").className = "header headerSortDown";
                                    }

                                }
                                let index_ = 3 + f
                                ordenarTabla(index_, false, "countryRankTable", false)
                            });
                            document.getElementById(actual_value).addEventListener('click', function () {
                                let display = "table-cell"
                                if (document.getElementById(actual_value + "_th").style.display === "table-cell") {
                                    display = "none"
                                }
                                let elementos = document.getElementsByClassName(actual_value)
                                Array.prototype.forEach.call(elementos, function (elemento) {
                                    let aux_display = "table-cell"
                                    if (document.getElementById(actual_value + "_th").style.display === "table-cell") {
                                        aux_display = "none"
                                    }
                                    elemento.style.display = aux_display;
                                });
                                document.getElementById(actual_value + "_th").style.display = display
                            });
                        })(table_values[f], f);
                    }
                }, 1000);
            }
        });
    }
    //Stats Xente competitions matches
    function StatsXenteNextMatchesClubhouse() {
        let h1Elements = document.querySelectorAll('h1.box_dark');
        let team_name = h1Elements[0].innerText
        let team_id = document.getElementById("tid1").value;
        GM_xmlhttpRequest({
            method: "GET",
            url: "https://statsxente.com/MZ1/Functions/tamper_user_next_matches.php?stx_u="+GM_getValue("stx_u","")+"&team_id=" + team_id+"&sport="+window.sport,
            headers: {
                "Content-Type": "application/json"
            },
            onload: function (response) {
                let data = JSON.parse(response.responseText);
                if (data.length > 0) {


                    GM_xmlhttpRequest({
                        method: "GET",
                        url: "https://www.managerzone.com/xml/team_matchlist.php?sport_id=" + window.sport_id + "&team_id=" + team_id + "&match_status=2&limit=100",
                        headers: {
                            "Content-Type": "application/json",
                            "Cookie": document.cookie
                        },
                        withCredentials: true,
                        onload: function (response) {

                            let matchesDate = []
                            let parser = new DOMParser();
                            let xmlDoc = parser.parseFromString(response.responseText, "text/xml");
                            let matches = xmlDoc.getElementsByTagName("Match");
                            let last_date = "2020-01-01"


                            for (let i = 0; i < matches.length; i++) {
                                if (matches[i].getAttribute("type") === "friendly") {
                                    let dateOnly = matches[i].getAttribute("date").split(" ")[0];
                                    last_date = dateOnly
                                    let teams = matches[i].getElementsByTagName("Team");

                                    for (let j = 0; j < teams.length; j++) {
                                        if (teams[j].getAttribute("teamId") !== team_id) {
                                            matchesDate.push(teams[j].getAttribute("teamId") + "-" + dateOnly)

                                        }
                                    }
                                }


                            }




                            let newContent = `
    <div id="tour-container" class="widgets-container">
        <div class="flex-wrap hub-widget-container">
            <div class="flex-grow-1 box_dark">
                <div id="clubhouse-widget-tour" class="widget-content clearfix">
                    <i class="fa minimize-button fa-minus-square" aria-hidden="true" data-time="1722549599"></i>
                    <span class="fa fa-stack fa-2x floatRight">
                        <i class="fa fa-circle fa-stack-2x fa-inverse"></i>
                        <i class="fa fa-thumbs-up fa-stack-1x green" aria-hidden="true"></i>
                </span>
                <h3 style="background-image: url('https://www.statsxente.com/MZ1/View/Images/main_icon.png');">Stats Xente</h3>
                <div class="widget-content-wrapper">
                    <div class="flex-wrap" style="margin-bottom: 35px;">
                        <div class="flex-grow-0" style="margin: 0 auto">
                            <img src="https://www.statsxente.com/MZ1/View/Images/main_icon.png" alt="" width="130" height="130">
                        </div>
                        <div class="flex-grow-1 textLeft">`


                            data.forEach(function (match_data) {

                                let dateObj1 = new Date(last_date);
                                let dateObj2 = new Date(match_data['fecha']);


                                let icon_ = "fa-check-square"
                                let style_ = ""
                                let flagFriendly = false;
                                if (dateObj1 < dateObj2) {
                                    icon_ = "fa-calendar-minus-o"
                                    style_ = "style='color:#e5ac00;'"
                                    flagFriendly = true;
                                } else {

                                    if (matchesDate.includes(match_data['rival_id'] + "-" + match_data['fecha'])) {
                                        if (window.sport === "hockey") {
                                            style_ = "style='color:#6d93fd;'"
                                        }
                                    } else {
                                        icon_ = "fa-times-square"
                                        style_ = "style='color:#AD4039;'"
                                        flagFriendly = true;


                                    }

                                }


                                let match = '<img alt="" src="https://www.managerzone.com/dynimg/badge.php?team_id=' + match_data['idEquipoLocal'] + '&sport="' + window.sport + ' width="15px" height="15px"/> '
                                    + team_name + ' - ' + match_data['rival_name'] + ' <img alt="" src="https://www.managerzone.com/dynimg/badge.php?team_id=' + match_data['idEquipoVisitante'] + '&sport="' + window.sport + ' width="15px" height="15px"/>'
                                if (match_data['field'] === "away") {
                                    match = '<img alt="" src="https://www.managerzone.com/dynimg/badge.php?team_id=' + match_data['idEquipoLocal'] + '&sport="' + window.sport + ' width="15px" height="15px"/> '
                                        + match_data['rival_name'] + ' - ' + team_name + ' <img alt="" src="https://www.managerzone.com/dynimg/badge.php?team_id=' + match_data['idEquipoVisitante'] + '&sport="' + window.sport + ' width="15px" height="15px"/>'
                                }


                                newContent += '<fieldset class="grouping self box_light_on_dark flex-nowrap" style="max-width: 555px; margin-left: 10px;">'
                                newContent += '<legend>' + match_data['clash_name'] + '</legend>'
                                newContent += '<div class="flex-grow-0 mission-icon">'
                                newContent += '<i class="fa ' + icon_ + ' green fa-2x t-checked" aria-hidden="true" ' + style_ + '></i>'
                                newContent += '</div>'
                                newContent += '<div class="flex-grow-1 mission">'

                                let link = "CompAmis_CALENDAR_View.php?" + 'id=' + match_data['idComp']
                                if (match_data['comp'] === "cup") {
                                    link = 'CompAmis_Cup_CALENDAR_View.php?grupo=' + match_data['grupo'] + '&id=' + match_data['idComp']
                                }


                                newContent += '<p><b><a href="https://www.statsxente.com/MZ1/View/' + link + '" target="_blank">' + match + '</a></b>'
                                newContent += "</br></p>"
                                newContent += 'Date: ' + match_data['fecha']
                                if (flagFriendly) {
                                    newContent += "<a href='https://www.managerzone.com/?p=challenges&challenge-tid=" + match_data['rival_id'] + "'><i class='fa fa-thumbs-up fa-lg challenge-thumb' aria-hidden='true'></i></a>"
                                }


                                newContent += '</p>'
                                newContent += '</div>'
                                newContent += '</fieldset>'
                            });




                            newContent += `</div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>`;




                            let contenedor = document.getElementById('tour-container');
                            if (data.length > 0) {
                                contenedor.insertAdjacentHTML('beforebegin', newContent);

                            }


                        }

                    });

                }


            }
        });

    }
    //Insert scout filter in transfers page
    async function insertScoutFilter() {
        let playersToCompare
        if (GM_getValue("transfersPlayerCompare")) {
            playersToCompare = await fetchTeamPlayers()
        }
        getDeviceFormat()
        let options = "<option value='any'>Any</option>";
        document
            .getElementById("attributes_search")
            .querySelectorAll(".floatLeft")
            .forEach(el => {
                if (el.children.length === 0 && el.textContent.trim() !== "") {
                    options += "<option value='" + el.textContent + "'>" + el.textContent + "</option>";
                }
            });

        let fontSize = "small"
        let txt = '<div class="transfer_header_text" style="display:none; cursor: pointer;" onclick="$(\'#scout_report_filter\').slideToggle();">Scout Report Filter</div>';

        txt += "<div style='display:none;' id='scout_report_filter'><table><tr>"
        txt += "<td>"
        //HP
        txt += "<div style='display:flex; align-items:center;'><span style='margin-top: 0.25em; margin-right: 0.5em; font-size: " + fontSize + "; font-weight: bolder;'>High Potential</span></td>";
        txt += "<td id='hp_stars' data-selected='0' style='white-space: nowrap;'><img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='1'/>";
        txt += "<img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='2'/>";
        txt += "<img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='3'/>";
        txt += "<img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='4'/>";
        txt += "</td>"




        txt += "<td>"
        txt += '<span style="margin-left: 0.5em; margin-top: 0.25em; font-size: ' + fontSize + '; font-weight: bolder;">HP1:</span></td>'
        txt += '<td><select id="hp1_select" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; border-color: white; color: ' + GM_getValue("color_native")
        txt += '; font-family: Roboto; font-weight: bold; font-size: revert;">'
        txt += options
        txt += "</select>"
        txt += "</td>"


        if (window.stx_device !== "computer") {
            txt += "</tr><tr><td></td><td></td>"
        }

        txt += "<td>"
        txt += '<span style="margin-left: 0.5em; margin-top: 0.25em; font-size: ' + fontSize + '; font-weight: bolder;">HP2:</span></td>'
        txt += '<td><select id="hp2_select" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; border-color: white; color: ' + GM_getValue("color_native")
        txt += '; font-family: Roboto; font-weight: bold; font-size: revert;">'
        txt += options
        txt += "</select>"
        txt += "</div>";
        txt += "</td></tr>"



        //LP
        txt += "<td>"
        txt += "<div style='display:flex; align-items:center;'><span style='margin-top: 0.25em; margin-right: 0.5em; font-size: " + fontSize + "; font-weight: bolder;'>Low Potential</span></td>";
        txt += "<td id='lp_stars' data-selected='0' style='white-space: nowrap;'><img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='1'/>";
        txt += "<img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='2'/>";
        txt += "<img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='3'/>";
        txt += "<img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='4'/>";
        txt += "</td>"


        txt += "<td>"
        txt += '<span style="margin-left: 0.5em; margin-top: 0.25em; font-size: ' + fontSize + '; font-weight: bolder;">LP1:</span></td>'
        txt += '<td><select id="lp1_select" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; border-color: white; color: ' + GM_getValue("color_native")
        txt += '; font-family: Roboto; font-weight: bold; font-size: revert;">'
        txt += options
        txt += "</select>"
        txt += "</td>"

        if (window.stx_device !== "computer") {
            txt += "</tr><tr><td></td><td></td>"
        }

        txt += "<td>"
        txt += '<span style="margin-left: 0.5em; margin-top: 0.25em; font-size: ' + fontSize + '; font-weight: bolder;">LP2:</span></td>'
        txt += '<td><select id="lp2_select" style="background-color: ' + GM_getValue("bg_native") + '; padding: 6px 3px; border-radius: 3px; width: 9em; border-color: white; color: ' + GM_getValue("color_native")
        txt += '; font-family: Roboto; font-weight: bold; font-size: revert;">'
        txt += options
        txt += "</select>"
        txt += "</div>";
        txt += "</td></tr>"


        txt += "<tr><td>"
        //HP
        txt += "<div style='display:flex; align-items:center;'><span style='margin-top: 0.25em; margin-right: 0.5em; font-size: " + fontSize + "; font-weight: bolder;'>Speed</span></td>";
        txt += "<td id='sp_stars' data-selected='0' style='white-space: nowrap;'><img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='1'/>";
        txt += "<img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='2'/>";
        txt += "<img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='3'/>";
        txt += "<img alt='' src='https://statsxente.com/MZ1/View/Images/star_rayo_l.png' width='20px' height='20px' data-index='4'/>";
        txt += "</td></tr></table></div>"
        let display="flex"
        let data="";
        if (window.stx_device !== "computer") {
            display="flex-wrap"
            data='<div style="margin-top:1em; flex-basis:100%; height:0;"></div>'
        }
        txt += '<div class="transfer_header_text" style="cursor: pointer;" onclick="$(\'#retired_filter\').slideToggle();">Stats Xente Filters</div>';
        txt += '<div id="retired_filter" style="display:'+display+'; gap:15px; align-items:center;">';
        txt += '<label><input type="checkbox" class="checkbox" id="retiring_players" name="retiring_players"> Retiring</label>';
        txt += '<label><input type="checkbox" class="checkbox" id="non_retiring_players" name="non_retiring_players">Non Retiring</label>';
        txt += '<label><input type="checkbox" class="checkbox" id="no_scout_report" name="no_scout_report">No Scout Report</label>';
        txt+=data
        txt+='<button class="stx-btn-nt" id="showExcludedPlayers">Excluded</button>  <button class="stx-btn-nt" id="showPlayersNotes">Notes</button>'
        txt += `Auto-Delete: <select class="statsxente" id="auto-delete-excluded" style="font-weight: bold; padding: 6px 3px; border-radius: 3px; color:${GM_getValue("color_native")}; background-color:${GM_getValue("bg_native")};">`
        let opciones = [
            { value: '-1', label: 'Never' },
            { value: '1', label: '1 Day' },
            { value: '2', label: '2 Days' },
            { value: '3', label: '3 Days' },
            { value: '15', label: '15 Days' },
            { value: '30', label: '30 Days' }
        ];

        txt += opciones.map(o =>`<option value='${o.value}'${String(o.value) === String(autoDeleteDaysLimit) ? ' selected' : ''}>${o.label}</option>`).join('');
        txt += '</select>';
        txt += '</div>'
        txt += '</div>'

        if (GM_getValue("transfersPlayerCompare")) {
            txt += '<div class="transfer_header_text" style="cursor: pointer;" onclick="$(\'#compare_player\').slideToggle();">Compare Players</div>';
            txt += `<div id="compare_player" style="z-index: 9999;
        background: white; color: black; padding: 8px; border-radius: 6px;">`;
            txt += `Player:
        <select class="statsxente" id="comparing_players" style="font-weight: bold; padding: 6px 3px; border-radius: 3px; color:${GM_getValue("color_native")}; background-color:${GM_getValue("bg_native")};">`
            txt += playersToCompare
            txt += '</select>';
            if (GM_getValue("playerPrice")) {
                txt+=" Distance: <input style='font-weight: bold; width: 2em; color:" + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native")+"; border-radius: 5px;' id='marketDistance' type='text' value='"+GM_getValue("marketDistance","3")+"'/>"
            }
            txt += '</div>'
        }



        //txt+='</div>'

        let txt1 = '<button class="btn-save" style="font-weight: bold; color:' + GM_getValue("color_native") + '; background-color:' + GM_getValue("bg_native")
        txt1 += '; font-family: \'Roboto\'; font-weight:bold; font-size:small; padding: 3px 0px;" id="searchScoutReport">'
        txt1 += '<img alt="" src="https://statsxente.com/MZ1/View/Images/main_icon.png" width="15px" height="15px"/> Search</button>'

        let tdr = document.getElementById("tdr");
        let copia = tdr.cloneNode(true);
        copia.id = "td_scout_report_button"
        copia.innerHTML = txt1;
        tdr.before(copia);





        document.getElementById("searchScoutReport").addEventListener("click", function () {
            event.preventDefault();
            insertPlayersFiltered()

        });


        document.getElementById("filters_search").insertAdjacentHTML("afterend", txt)

        document.getElementById("auto-delete-excluded").addEventListener('change', function () {
            GM_setValue("autoDeleteDaysLimit",document.getElementById("auto-delete-excluded").value)
        });
        if (GM_getValue("playerPrice")) {
            document.getElementById("marketDistance").addEventListener("change", function () {
                GM_setValue("marketDistance",document.getElementById("marketDistance").value)

            });
        }



        if (GM_getValue("transfersPlayerCompare")) {
            document.getElementById("comparing_players").addEventListener("change", async function () {

                let elementos1 = document.querySelectorAll('div[id^="player_comparing_"]');
                for (let i = 0; i < elementos1.length; i++) {
                    let el = elementos1[i]
                    let currentId = el.id.replace('player_comparing_', '');
                    let clase = "loader-" + window.sport
                    let txtToInsert =
                        "<div style='text-align:center;'>" +
                        "<div id='hp_loader_comparing" + currentId + "' style='width:50%; margin:0 auto;'>" +
                        "<div style='text-align:center;'><b>Loading...</b></div>" +
                        "<div id='loader' class='" + clase + "' style='height:15px;'></div>" +
                        "</div>" +
                        "</div>";
                    document.getElementById("player_comparing_" + currentId).innerHTML = txtToInsert;
                }

                let actual_id = document.getElementById("comparing_players").value
                let test = await fetchPlayerTableSkills("https://www.managerzone.com/?p=players&pid=" + actual_id);
                let skillsTablePlayer = test.querySelector('table.player_skills.player_skills_responsive');
                let tableData = skillsTablePlayer.outerHTML
                let playerName = test.querySelector('span.player_name');


                let table = test.querySelector(".dg_playerview_info." + window.sport + " table");
                let edad = 0, valor = 0, salario = 0, skillsTotal = 0, season = 0
                let tr = table.querySelectorAll("tr")[0];
                let td = tr.querySelectorAll("td")[0];
                let strong = td.querySelector("strong");
                edad = strong ? strong.textContent.trim() : null;

                let trs = table.querySelectorAll("tr");
                let start = 4;
                let maxChecks = 5;
                let index = 4;
                for (let i = start; i < trs.length && i < start + maxChecks; i++) {
                    let tr = trs[i];
                    if (tr && tr.textContent.includes(GM_getValue("currency"))) {
                        break;
                        index++
                    }
                }


                tr = table.querySelectorAll("tr")[index];
                td = tr.querySelectorAll("td")[0];
                let span = td.querySelector("span");
                valor = span ? span.textContent.trim() : null;
                valor = valor.replace(GM_getValue("currency"), "")
                valor = valor.replace(/\s+/g, '');
                valor = formatNum(valor)
                index++;

                tr = table.querySelectorAll("tr")[index];
                if (tr.innerHTML.includes(GM_getValue("currency"))) {
                    td = tr.querySelectorAll("td")[0];
                    span = td.querySelector("span");
                    salario = span ? span.textContent.trim() : null;
                    salario = salario.replace(GM_getValue("currency"), "")
                    salario = salario.replace(/\s+/g, '');
                    salario = formatNum(salario)
                } else {
                    salario = "Youth"
                }
                index++;

                tr = table.querySelectorAll("tr")[index];
                td = tr.querySelectorAll("td")[0];
                span = td.querySelector("span.bold");
                skillsTotal = span ? span.textContent.trim() : null;

                tr = table.querySelectorAll("tr")[2];
                td = tr.querySelectorAll("td")[0];
                strong = td.querySelector("strong");
                season = strong ? strong.textContent.trim() : null;
                let icon = "fa-hockey-puck"
                if (window.sport == "soccer") {
                    icon = "fa-futbol"
                }
                tableData = skillsTablePlayer.outerHTML
                let font_size = "12px"
                let bg = "#f7f6f2"

                const infoGrid = `

<div style="padding:4px 4px 6px;font-family:sans-serif;">
  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;">

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-user"></i>
      <span style="font-size:11px;color:#AD4039;">Age</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${edad} (S:${season})</span>
    </div>


    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid ${icon}"></i>
      <span style="font-size:11px;color:#AD4039;">Skills Total</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${skillsTotal}</span>
    </div>

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-chart-line"></i>
      <span style="font-size:11px;color:#AD4039;">Value</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${valor}</span>
    </div>

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-coins"></i>
      <span style="font-size:11px;color:#AD4039;">Salary</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${salario}</span>
    </div>

  </div>
</div>`;






                elementos1 = document.querySelectorAll('div[id^="player_comparing_"]');
                for (let i = 0; i < elementos1.length; i++) {
                    let el = elementos1[i]
                    let currentId = el.id.replace('player_comparing_', '');
                    let clase = "loader-" + window.sport
                    let txtToInsert =
                        "<div style='text-align:center;'>" +
                        "<div id='hp_loader_comparing" + currentId + "' style='width:50%; margin:0 auto;'>" +
                        "<div style='text-align:center;'><b>Loading...</b></div>" +
                        "<div id='loader' class='" + clase + "' style='height:15px;'></div>" +
                        "</div>" +
                        "</div>";
                    document.getElementById("player_comparing_" + currentId).innerHTML = txtToInsert;
                    //let txt="<div id='player_comparing_"+currentId+"' style='margin: 0 auto;'><h2 style='text-align: center; color: "+GM_getValue("color_native")+"; background-color: "+GM_getValue("bg_native")+"; border-radius:5px; text-shadow: 1px 1px black;'>"+playerName.textContent+"</h2>"+tableData+"</div>"
                    let txt = "<div id='player_comparing_" + currentId + "' style='margin: 0 auto;'>"
                    txt += "<h2 style='margin-bottom: 1px; text-align: center; color:" + GM_getValue("color_native") + "; background-color: " + GM_getValue("bg_native") + "; border-radius:5px; text-shadow: 1px 1px black;'>"
                    txt += playerName.textContent + "</h2>"
                    txt += infoGrid
                    txt += tableData + "</div>"
                    document.getElementById("player_comparing_" + currentId).innerHTML = txt;
                }

            });

        }

        if ((GM_getValue("transfersPlayerCompare")) && (GM_getValue("floatingDropdown"))) {

            const retiredFilter = document.getElementById('compare_player');
            const originalPosition = retiredFilter.getBoundingClientRect().top + window.scrollY;


            window.addEventListener('scroll', () => {
                let left="87%"
                let top="20%"
                if (window.stx_device === "mobile") {
                    left="65%"
                    top="20%"
                }
                if (window.scrollY > originalPosition) {
                    retiredFilter.style.position = 'fixed';
                    retiredFilter.style.left = left;
                    retiredFilter.style.top = top;
                    retiredFilter.style.transform = 'translateY(-50%)';
                    retiredFilter.style.boxShadow = "0 2px 8px rgba(0,0,0,0.2)"
                    document.getElementById("comparing_players").style.display="block"

                    if (GM_getValue("playerPrice")) {
                        document.getElementById("marketDistance").style.removeProperty('width');
                    }
                } else {
                    document.getElementById("comparing_players").style.display="inline-flex"
                    if (GM_getValue("playerPrice")) {
                        document.getElementById("marketDistance").style.width="2em"
                    }
                    retiredFilter.style.position = 'static';
                    retiredFilter.style.transform = 'none';
                    retiredFilter.style.boxShadow = "none"

                }
            });
        }


        document.querySelectorAll("#hp_stars img[data-index]").forEach(img => {
            img.addEventListener("mouseover", () => hoverStarsTM(img));
            img.addEventListener("mouseout", () => resetStarsTM(img));
            img.addEventListener("click", () => selectStarsTM(img));
        });

        document.querySelectorAll("#lp_stars img[data-index]").forEach(img => {
            img.addEventListener("mouseover", () => hoverStarsTM(img));
            img.addEventListener("mouseout", () => resetStarsTM(img));
            img.addEventListener("click", () => selectStarsTM(img));
        });

        document.querySelectorAll("#sp_stars img[data-index]").forEach(img => {
            img.addEventListener("mouseover", () => hoverStarsTM(img));
            img.addEventListener("mouseout", () => resetStarsTM(img));
            img.addEventListener("click", () => selectStarsTM(img));
        });

        document.getElementById('showExcludedPlayers').addEventListener('click', (e) =>{
                e.preventDefault();
                e.stopPropagation();
                injectExcludedPlayers();
                openExcludedPlayersModal();
            }
        );

        document.getElementById('showPlayersNotes').addEventListener('click', (e) =>{
                e.preventDefault();
                e.stopPropagation();
                injectNoteslayers();
                openNotesPlayersModal();
            }
        );

    }
    async function insertPlayersFiltered() {
        document.getElementById("searchb").addEventListener('click', function () {
            if (document.getElementById("search_menu_top_stx")) { document.getElementById("search_menu_top_stx").remove() }
            if (document.getElementById("search_menu_bottom_stx")) { document.getElementById("search_menu_bottom_stx").remove() }
            if (document.getElementById("search_div_top")) { document.getElementById("search_div_top").style.display = "" }
            if (document.getElementById("search_div_bottom")) { document.getElementById("search_div_bottom").style.display = "" }
            if (document.getElementById("players_container_stx")) { document.getElementById("players_container_stx").remove() }
            document.getElementById("players_container").style.display = ""
            document.getElementById("players_container").style.width = ""
            document.querySelectorAll('[id^="team_data_"], [id^="card_"]').forEach(el => el.remove());
            addTeamInfoMarket()
        });

        searchResults = []

        let min_hp_stars = document.getElementById("hp_stars").dataset.selected;
        let min_lp_stars = document.getElementById("lp_stars").dataset.selected;
        let min_sp_stars = document.getElementById("sp_stars").dataset.selected;
        let hp_skills = []
        let lp_skills = []

        if (document.getElementById("hp1_select").value !== "any") { hp_skills.push(document.getElementById("hp1_select").value) }
        if (document.getElementById("hp2_select").value !== "any") { hp_skills.push(document.getElementById("hp2_select").value) }

        if (document.getElementById("lp1_select").value !== "any") { lp_skills.push(document.getElementById("lp1_select").value) }
        if (document.getElementById("lp2_select").value !== "any") { lp_skills.push(document.getElementById("lp2_select").value) }

        if ((parseInt(min_hp_stars) === 0) && (parseInt(min_lp_stars) === 0) && (parseInt(min_sp_stars) === 0) && (hp_skills.length === 0) && (lp_skills.length === 0)
            && (!document.getElementById("retiring_players").checked) && (!document.getElementById("non_retiring_players").checked) && (!document.getElementById("no_scout_report").checked)) {
            document.getElementById("searchb").click()
            return;
        }


        let original = document.getElementById("players_container");
        original.style.display = "none";
        if (!document.getElementById("loading_bar")) {
            if (!document.getElementById("players_container_stx")) {
                let clone = original.cloneNode(true);
                clone.id = "players_container_stx";
                clone.style.display = "";
                clone.innerHTML = "<div></div>"
                original.parentNode.insertBefore(clone, original);
            } else {
                document.getElementById("players_container_stx").style.display = "";
                document.getElementById("players_container_stx").style.width = "";
            }

            let commonParams = {
                u: document.querySelector('[name="u"]').value,
                nationality: document.querySelector('[name="nationality"]').value,
                deadline: document.querySelector('[name="deadline"]').value,
                category: document.querySelector('[name="category"]').value,
                valuea: document.querySelector('[name="valuea"]').value,
                valueb: document.querySelector('[name="valueb"]').value,
                bida: document.querySelector('[name="bida"]').value,
                bidb: document.querySelector('[name="bidb"]').value,
                agea: document.querySelector('[name="agea"]').value,
                ageb: document.querySelector('[name="ageb"]').value,
                birth_season_low: document.querySelector('[name="birth_season_low"]').value,
                birth_season_high: document.querySelector('[name="birth_season_high"]').value,
                tot_low: document.querySelector('[name="tot_low"]').value,
                tot_high: document.querySelector('[name="tot_high"]').value,
                s0a: document.querySelector('[name="s0a"]').value,
                s0b: document.querySelector('[name="s0b"]').value,
                s1a: document.querySelector('[name="s1a"]').value,
                s1b: document.querySelector('[name="s1b"]').value,
                s2a: document.querySelector('[name="s2a"]').value,
                s2b: document.querySelector('[name="s2b"]').value,
                s3a: document.querySelector('[name="s3a"]').value,
                s3b: document.querySelector('[name="s3b"]').value,
                s4a: document.querySelector('[name="s4a"]').value,
                s4b: document.querySelector('[name="s4b"]').value,
                s5a: document.querySelector('[name="s5a"]').value,
                s5b: document.querySelector('[name="s5b"]').value,
                s6a: document.querySelector('[name="s6a"]').value,
                s6b: document.querySelector('[name="s6b"]').value,
                s7a: document.querySelector('[name="s7a"]').value,
                s7b: document.querySelector('[name="s7b"]').value,
                s8a: document.querySelector('[name="s8a"]').value,
                s8b: document.querySelector('[name="s8b"]').value,
                s9a: document.querySelector('[name="s9a"]').value,
                s9b: document.querySelector('[name="s9b"]').value,
                s10a: document.querySelector('[name="s10a"]').value,
                s10b: document.querySelector('[name="s10b"]').value,
                srsa_high: document.querySelector('[name="srsa_high"]').value,
                srsb_high: document.querySelector('[name="srsb_high"]').value,
                srsa_low: document.querySelector('[name="srsa_low"]').value,
                srsb_low: document.querySelector('[name="srsb_low"]').value,
                srss_high: document.querySelector('[name="srss_high"]').value,
                srss_low: document.querySelector('[name="srss_low"]').value,
                srss_youth: document.querySelector('[name="srss_youth"]').value,
            }
            if (window.sport === "soccer") {
                commonParams["s11a"] = document.querySelector('[name="s11a"]').value
                commonParams["s11b"] = document.querySelector('[name="s11b"]').value
                commonParams["s12a"] = document.querySelector('[name="s12a"]').value
                commonParams["s12b"] = document.querySelector('[name="s12b"]').value
            }
            let params = new URLSearchParams(commonParams);
            let query = params.toString();
            let base = `https://www.managerzone.com/ajax.php?p=transfer&sub=transfer-search&sport=${window.sport}&issearch=true&${query}&o=`
            let container = ""
            container = document.createElement("div");
            container.innerHTML = "";
            let color = "#2C81DB"
            if (window.sport === "soccer") { color = "#4CAF50" }

            let progress = `
    <div id="loading_bar"></br><br><br><div style="background:#f0f0f0;padding:10px;border-radius:5px;z-index:99999;color:black;min-width:200px">
        <div style="margin-bottom:5px; font-size: small; font-weight: bolder;">Loading... <span id="mz_progress_text">0%</span></div>
        <div style="background:#555;border-radius:3px;height:10px">
            <div id="mz_progress_bar" style="background:${color};height:10px;border-radius:3px;width:0;transition:width 0.3s"></div>
        </div>
    </div></div>
`;

            document.getElementById("tdsave").insertAdjacentHTML("afterend", progress)







            document.getElementById("players_container").style.display = "none"



            setTimeout(async function () {
                let results = [];
                let firstData = await fetchRequestTM(base + 0)
                let pages = Math.floor(firstData.totalHits / 20) * 20;
                if (pages > 500) { pages = 500 }
                results.push(firstData)

                let urls = [];
                for (let i = 20; i <= pages; i += 20) {
                    urls.push(base + i);
                }

                let completed = 0;
                let total = urls.length;

                percent = Math.round((1 / total) * 100);
                document.getElementById("mz_progress_bar").style.width = percent + "%";
                document.getElementById("mz_progress_text").textContent = percent + "%";
                let chunk_size = 20
                for (let i = 0; i < urls.length; i += chunk_size) {
                    let chunk = urls.slice(i, i + chunk_size);
                    let chunkResults = await Promise.all(chunk.map(url => fetchRequestTM(url, total)));
                    results.push(...chunkResults);
                    completed += chunk.length;
                    percent = Math.round((completed / total) * 100);
                    document.getElementById("mz_progress_bar").style.width = percent + "%";
                    document.getElementById("mz_progress_text").textContent = percent + "%";
                }
                percent = 90;
                document.getElementById("mz_progress_bar").style.width = percent + "%";
                document.getElementById("mz_progress_text").textContent = percent + "%";






                // Procesa todos los resultados
                let contShowed = 0;
                results.forEach(data => {
                    let parser = new DOMParser();
                    let doc1 = parser.parseFromString(data.players, "text/html");
                    let players = doc1.querySelectorAll(".playerContainer");
                    players.forEach(p => {
                        let scout = p.querySelectorAll(".scout_report_row.box_dark");
                        const retiring = document.getElementById("retiring_players").checked;
                        const nonRetiring = document.getElementById("non_retiring_players").checked;
                        const noneSelected = !retiring && !nonRetiring;
                        const isRetiring = p.querySelector(".dg_playerview_retire") !== null;
                        const noScoutReport = document.getElementById("no_scout_report").checked;

                        const scoutCondition = noScoutReport ? scout.length === 0 : true;

                        if ((noneSelected || (retiring && isRetiring) || (nonRetiring && !isRetiring)) && scoutCondition) {
                            if (contShowed < 20) {
                                container.appendChild(p.cloneNode(true));
                            }
                            searchResults.push(p.cloneNode(true))
                            contShowed++;
                        }

                    });

                });

                document.getElementById("players_container_stx").innerHTML = container.innerHTML;
                if (document.getElementById("gw_run")) { document.getElementById("gw_run").click() }
                if (document.getElementById("stxc_colorize_skills_mobile")) { document.getElementById("stxc_colorize_skills_mobile").click() }
                percent = 100;
                document.getElementById("mz_progress_bar").style.width = percent + "%";
                document.getElementById("mz_progress_text").textContent = percent + "%";
                document.getElementById("loading_bar").remove()


                if (!document.getElementById("mz_first_top")) {
                    let search_divs = document.querySelectorAll(".transferSearchPages ");
                    search_divs[0].id = "search_div_top"
                    search_divs[0].style.display = "none"
                    search_divs[1].id = "search_div_bottom"
                    search_divs[1].style.display = "none"

                    let search_menu_top = `
    <div id="search_menu_top_stx" style="width: 75%; background:transparent;padding:10px;border-radius:5px;z-index:99999;color:black;display:block;gap:8px;align-items:center;margin:0 auto;text-align:center;">
        <button id="mz_first_top" style="background:${GM_getValue("bg_native")};color:white;border:none;padding:5px 10px;border-radius:3px;cursor:pointer">⏮</button>
        <button id="mz_prev_top" style="background:${GM_getValue("bg_native")};color:white;border:none;padding:5px 10px;border-radius:3px;cursor:pointer">◀</button>
        <span id="mz_page_info_top" style="min-width:80px;text-align:center">Page 1 / ?</span>
        <button id="mz_next_top" style="background:${GM_getValue("bg_native")};color:white;border:none;padding:5px 10px;border-radius:3px;cursor:pointer">▶</button>
        <button id="mz_last_top" style="background:${GM_getValue("bg_native")};color:white;border:none;padding:5px 10px;border-radius:3px;cursor:pointer">⏭</button>
    </div>
`;


                    let search_menu_bottom = `
        <div id="search_menu_bottom_stx" style="width: 75%; background:transparent;padding:10px;border-radius:5px;z-index:99999;color:black;display:block;gap:8px;align-items:center;margin:0 auto;text-align:center;">
        <button id="mz_first_bottom" style="background:${GM_getValue("bg_native")};color:white;border:none;padding:5px 10px;border-radius:3px;cursor:pointer">⏮</button>
        <button id="mz_prev_bottom" style="background:${GM_getValue("bg_native")};color:white;border:none;padding:5px 10px;border-radius:3px;cursor:pointer">◀</button>
        <span id="mz_page_info_bottom" style="min-width:80px;text-align:center">Page 1 / ?</span>
        <button id="mz_next_bottom" style="background:${GM_getValue("bg_native")};color:white;border:none;padding:5px 10px;border-radius:3px;cursor:pointer">▶</button>
        <button id="mz_last_bottom" style="background:${GM_getValue("bg_native")};color:white;border:none;padding:5px 10px;border-radius:3px;cursor:pointer">⏭</button>
    </div>
`;

                    document.getElementById("search_div_top").insertAdjacentHTML("beforebegin", search_menu_top)
                    document.getElementById("search_div_bottom").insertAdjacentHTML("afterend", search_menu_bottom)




                    document.getElementById("mz_first_top").addEventListener("click", () => goToPageTM(1));
                    document.getElementById("mz_prev_top").addEventListener("click", () => goToPageTM(currentPage - 1));
                    document.getElementById("mz_next_top").addEventListener("click", () => goToPageTM(currentPage + 1));
                    document.getElementById("mz_last_top").addEventListener("click", () => goToPageTM(totalPages));


                    document.getElementById("mz_first_bottom").addEventListener("click", () => goToPageTM(1));
                    document.getElementById("mz_prev_bottom").addEventListener("click", () => goToPageTM(currentPage - 1));
                    document.getElementById("mz_next_bottom").addEventListener("click", () => goToPageTM(currentPage + 1));
                    document.getElementById("mz_last_bottom").addEventListener("click", () => goToPageTM(totalPages));



                }

                currentPage = 1;
                totalPages = Math.ceil(searchResults.length / 20);


                updatePageInfoTM();
                document.getElementById("players_container_stx").style.width = ""
                addTeamInfoMarket()
            }, 10);



        }


    } // acaba aqui
    //Tax boxex
    function renderTaxBoxes(fee_, compra_, venta_, dias, tax_, all_taxes_, profit_, tax_rate, gross_, value_,salary_) {
        let disp = "block";


        if (tax_ < 0) {
            tax_ = 0
            all_taxes_ = fee_
        }

        if (venta_ === 0) {
            disp = "none"
        }


        let dispg = "";
        if (compra_ === 0) {
            dispg = "none"
        }

        let disp_row = ""

        let class_ = "pc-success"
        if (profit_ < 0) {
            class_ = "pc-danger"
            disp_row = "none"
        }

        let classg_ = "pc-success"
        if (gross_ < 0) {
            classg_ = "pc-danger"
        }


        let disp_row_salary = "";
        let t_salary=0;
        if (salary_ === 0) {
            disp_row_salary = "none"
        }else{
            let current_value_SEK=convertCurrency(value_, GM_getValue("currency"), 'SEK');;
            let t_salary_EnTuDivisa=salary_
            let ofertaSEK = convertCurrency(venta_,GM_getValue("currency"), 'SEK');
            let salarioSEK = Math.round((ofertaSEK + current_value_SEK) / 200);
            let nuevoSalario = Math.max(
                Math.round(convertCurrency(salarioSEK, 'SEK',GM_getValue("currency"))),
                t_salary_EnTuDivisa
            );
            t_salary=nuevoSalario;
        }



        let compra = compra_.toLocaleString('es-ES').replace(/\./g, ' ') + " " + GM_getValue("currency")
        let venta = venta_.toLocaleString('es-ES').replace(/\./g, ' ') + " " + GM_getValue("currency")
        let fee = fee_.toLocaleString('es-ES').replace(/\./g, ' ') + " " + GM_getValue("currency")
        let tax = tax_.toLocaleString('es-ES').replace(/\./g, ' ') + " " + GM_getValue("currency")
        let all_taxes = all_taxes_.toLocaleString('es-ES').replace(/\./g, ' ') + " " + GM_getValue("currency")
        let profit = profit_.toLocaleString('es-ES').replace(/\./g, ' ') + " " + GM_getValue("currency")
        let gross = gross_.toLocaleString('es-ES').replace(/\./g, ' ') + " " + GM_getValue("currency")

        let value = value_.toLocaleString('es-ES').replace(/\./g, ' ') + " " + GM_getValue("currency")
        let t_salary_ = t_salary.toLocaleString('es-ES').replace(/\./g, ' ') + " " + GM_getValue("currency")

        let txt = "Purchase Price"
        let compra_val = compra
        if (compra_ === 0) {
            txt = "Value"
            compra_val = value
        }


        if (compra_ === 0) { dias = "All Carreer" }

        let html;

        if (GM_getValue("transfer_grid_4")) {
            html = `
        <div id="profit-card" style='margin:0 auto; text-align:center;'>
            <div class="pc-header" style="display:none;">
                <div class="pc-header-left">
                    <div class="pc-avatar" id="pc-avatar">??</div>
                    <div>
                        <div class="pc-player-name" id="pc-name">—</div>
                        <div class="pc-player-id"   id="pc-id">—</div>
                    </div>
                </div>
                <span class="pc-badge pc-badge-warning" id="pc-badge">— tasa</span>
            </div>
            <div class="pc-grid">
                <div class="pc-metric">
                    <div class="pc-metric-label">${txt}</div>
                    <div class="pc-metric-value" id="pc-compra">${compra_val}</div>
                </div>
                <div class="pc-metric">
                    <div class="pc-metric-label">Sell Price</div>
                    <div class="pc-metric-value" id="pc-venta">${venta}</div>
                </div>
                <div class="pc-metric">
                    <div class="pc-metric-label">Days</div>
                    <div class="pc-metric-value" id="pc-dias">${dias}</div>
                </div>
                <div class="pc-metric">
                    <div class="pc-metric-label">Tax</div>
                    <div class="pc-metric-value" id="pc-impuesto">${tax_rate * 100}%</div>
                </div>
            </div>
            <div class="pc-divider"></div>
            <div class="pc-breakdown" style="display:${disp};">
                <div class="pc-row" style="display:none;">
                    <span>Beneficio bruto</span>
                    <span id="pc-bruto">—</span>
                </div>
                <div class="pc-row" style="display:${disp_row};">
                    <span>Tax (${tax_rate * 100}%)</span>
                    <span id="pc-tasa-txt" class="pc-warning">${tax}</span>
                </div>
                 <div class="pc-row" style="display:${disp_row};">
                    <span>Fee (1.25%)</span>
                    <span id="pc-tasa-txt" class="pc-warning">${fee}</span>
                </div>
                <div class="pc-row" style="display:${disp_row};">
                    <span>Total</span>
                    <span id="pc-imp-eur" class="pc-danger">${all_taxes}</span>
                </div>

                <div class="pc-divider-sm"></div>
                 <div class="pc-total-row" style="display:${disp_row_salary};">
                    <span class="pc-total-label">Salary</span>
                    <span class="pc-total-value" id="pc-neto" style="font-size:11px;">${t_salary_}</span>
                </div>

                 <div class="pc-total-row" style="display:${dispg};">
                    <span class="pc-total-label">Gross Profit</span>
                    <span class="pc-total-value ${classg_}" id="pc-neto">${gross}</span>
                </div>
                <div class="pc-total-row">
                    <span class="pc-total-label">Net Profit</span>
                    <span class="pc-total-value ${class_}" id="pc-neto">${profit}</span>
                </div>
            </div>
        </div>
    `;


        } else {

            html = `
   <div id="profit-card" style='margin:0 auto; text-align:center;'>
        <div class="pc-grid">
            <div class="pc-metric">
                <div class="pc-metric-label">Purchase</div>
                <div class="pc-metric-value">${compra}</div>
            </div>
            <div class="pc-metric">
                <div class="pc-metric-label">Sell</div>
                <div class="pc-metric-value">${venta}</div>
            </div>
            <div class="pc-metric">
                <div class="pc-metric-label">Days</div>
                <div class="pc-metric-value">${dias}</div>
            </div>
            <div class="pc-metric">
                <div class="pc-metric-label">Tax</div>
                <div class="pc-metric-value">${tax_rate * 100}%</div>
            </div>
        </div>
        <div class="pc-divider"></div>
        <div class="pc-breakdown" style="display:${disp};">
            <div class="pc-row" style="display:${disp_row};">
                <span>Tax (${tax_rate * 100}%)</span>
                <span class="pc-warning">${tax}</span>
            </div>
            <div class="pc-row" style="display:${disp_row};">
                <span>Fee (1.25%)</span>
                <span class="pc-warning">${fee}</span>
            </div>
            <div class="pc-row" style="display:${disp_row};">
                <span>Total</span>
                <span class="pc-danger">${all_taxes}</span>
            </div>
            <div class="pc-divider-sm"></div>
             <div class="pc-total-row" style="display:${disp_row_salary};">
                    <span class="pc-total-label">Salary</span>
                    <span class="pc-total-value" id="pc-neto" style="font-size:11px;">${t_salary_}</span>
                </div>
            <div class="pc-total-row" style="display:${dispg};">
                <span class="pc-total-label">Gross Profit</span>
                <span class="pc-total-value ${classg_}">${gross}</span>
            </div>
            <div class="pc-total-row">
                <span class="pc-total-label">Net Profit</span>
                <span class="pc-total-value ${class_}">${profit}</span>
            </div>
        </div>
    </div>
`;

        }

        return html

    }
    //Insert tax data on sell player page
    function taxOnSell() {
        let spans = document.querySelectorAll(".player_icon_placeholder.sell_player");
        spans.forEach(span => {
            span.addEventListener('click', async function () {
                //setTimeout(async() => {
                await waitForElement("#sellPlayer", 5000)
                let form = document.getElementById('sellPlayer');
                let action = form?.getAttribute('action');
                let pid = null;
                if (action) {
                    let url = new URL(action, window.location.origin);
                    pid = url.searchParams.get('pid');
                }
                let player_data = await getDataPlayerTM(pid)

                document.getElementById('startbid').addEventListener('keyup', function () {
                    let form = document.getElementById('sellPlayer');
                    let table = form?.querySelector('table');
                    let rows = table.querySelectorAll('tr');
                    let fifthRow = rows[4];
                    let tds = fifthRow?.querySelectorAll('td');
                    let fee = parseInt(document.getElementById('fee_startbid').value)
                    let tax_rate = document.getElementById('tax_rate').textContent.replace("%", "")
                    tax_rate = parseFloat(tax_rate)
                    tax_rate = tax_rate / 100
                    let venta = parseFloat(document.getElementById('startbid').value)
                    let compra = player_data['purchase_price']
                    if (compra === 0) { compra = player_data['value'] }
                    let tax = (venta - compra) * tax_rate
                    if (tax < 0) { tax = 0 }
                    let profit = (venta - player_data['purchase_price']) - fee - tax
                    let gross_profit = venta - tax - fee
                    if (profit < 0) { gross_profit = venta - fee }
                    let html_ = renderTaxBoxes(Math.round(fee), player_data['purchase_price'], venta, player_data['days'], Math.round(tax),
                        Math.round(tax + fee), Math.round(profit), tax_rate, Math.round(gross_profit), player_data['value'],0);
                    let html = "<div id='tax_data'>" + html_ + "</div>"
                    if (document.getElementById('tax_data')) { document.getElementById('tax_data').remove() }
                    tds[0].innerHTML = html + tds[0].innerHTML
                });
                //}, 1000);


            });

        });


    }
    //Insert skills resume on tactic page
    function processTacticSkillsData() {
        GM_setValue("showSkillsResumeTemp", GM_getValue("showSkillsResume"))
        let playersMap = new Map();
        let sSkillNames = []
        let cont = 0;
        sSkillNames.push(mz.translations["age"])
        teamTactic.tacticsData.TeamPlayers.Player.forEach(player => {
            let skills = [];
            skills.push(parseInt(player["@attributes"].age))
            let cont1 = 0;
            player.Skills.forEach(skill => {
                if (window.sport === "hockey") {
                    if (cont1 > 0) {
                        skills.push(parseInt(skill["@attributes"].value))
                    }
                    if (cont === 0) {
                        if (cont1 > 0) {
                            sSkillNames.push(mz.translations[skill["@attributes"].name + "_short"])
                        }
                    }
                    cont1++;
                } else {
                    if (cont1 < 11) {
                        skills.push(parseInt(skill["@attributes"].value))
                    }
                    if (cont === 0) {
                        if (cont1 < 11) {
                            sSkillNames.push(mz.translations[skill["@attributes"].name + "_short"])
                        }
                    }
                    cont1++;
                }
            });
            let data = { "id": player["@attributes"].playerId, "name": player["@attributes"].playerName, "skills": skills }
            playersMap.set(player["@attributes"].playerId, data)
            cont++;
        });


        if (window.sport === "hockey") {
            tacticsSkillsResumeHockey(playersMap, sSkillNames)
            let target = document.getElementById("lineups");
            let observer = new MutationObserver((mutations) => {
                mutations.forEach(() => {
                    tacticsSkillsResumeHockey(playersMap, sSkillNames)
                });
            });

            observer.observe(target, {
                attributes: true,
                childList: true,
                subtree: true,
                attributeFilter: ["class"]
            });

        } else {
            tactisSkillsResume(playersMap, sSkillNames)
            let target = document.getElementById("pitch-wrapper");
            let observer = new MutationObserver((mutations) => {
                mutations.forEach(() => {
                    tactisSkillsResume(playersMap, sSkillNames)
                });
            });
            observer.observe(target, {
                attributes: true,
                childList: true,
                subtree: true,
                attributeFilter: ["class"]
            });

        }


    }
    function tacticsSkillsResumeHockey(playersMap, sSkillNames) {
        if (document.getElementById("skillsTable")) { document.getElementById("skillsTable").remove() }
        let totalSkills = Array(11).fill(0);
        let l1 = Array(11).fill(0);
        let l2 = Array(11).fill(0);
        let l3 = Array(11).fill(0);
        let l4 = Array(11).fill(0);
        let p1 = Array(11).fill(0);
        let p2 = Array(11).fill(0);
        let b1 = Array(11).fill(0);
        let b2 = Array(11).fill(0);
        let gk = Array(11).fill(0);
        let linesName = ["L1", "L2", "L3", "L4", "P1", "P2", "B1", "B2", "GK"];
        let totalPlayers = 0;
        let totalSkillsSUM = 0;


        let totalPlayersNoGK = 0;
        let totalSkillsNoGK = Array(11).fill(0);
        let totalSkillsSUMNoGK = 0;

        let processedPlayers = [];

        ["#n1", "#n2", "#n3", "#n4", "#p1", "#p2", "#b1", "#b2", "#goalkeeper"].forEach((selector, lineIndex) => {
            let line = [l1, l2, l3, l4, p1, p2, b1, b2, gk][lineIndex];
            let lineTotal = 0;

            document.querySelectorAll(`${selector} [data-pid]`).forEach(el => {
                let id = el.dataset.pid;
                let skills = playersMap.get(id).skills;
                if (!["#p1", "#p2", "#b1", "#b2"].includes(selector)) {
                    if (!processedPlayers.includes(id)) {
                        totalPlayers++;
                    }
                }

                if (!["#p1", "#p2", "#b1", "#b2", "#goalkeeper"].includes(selector)) {
                    if (!processedPlayers.includes(id)) {
                        totalPlayersNoGK++;
                    }
                }
                skills.forEach((val, i) => {
                    line[i] += val;
                    if (i > 0) lineTotal += val;

                    if (!["#p1", "#p2", "#b1", "#b2"].includes(selector)) {
                        if (!processedPlayers.includes(id)) {
                            totalSkills[i] += val;
                            if (i > 0) totalSkillsSUM += val;
                        }


                    }

                    if (!["#p1", "#p2", "#b1", "#b2", "#goalkeeper"].includes(selector)) {
                        if (!processedPlayers.includes(id)) {
                            totalSkillsNoGK[i] += val;
                            if (i > 0) totalSkillsSUMNoGK += val;
                        }


                    }



                });
                processedPlayers.push(id);
            });
            line.push(lineTotal); // Al final del loop, añade la suma al final de la línea
        });

        let styleIcon = ""
        let styleSep = " style='display:none;'";
        let styleTable = "none"
        if (GM_getValue("showSkillsResumeTemp") === true) {
            styleIcon = " active"
            styleSep = "style='padding-top:5px;'";
            styleTable = "table"
        }

        let playersNum = 5;
        let html = "<div id='skillsTable'>"
        html += '<div id="moreInfo" class="expandable-icon' + styleIcon + '" style="margin: 0 auto; cursor:pointer; background-color:' + GM_getValue("bg_native") + ';"><div id="line1" class="line"></div><div  id="line2" class="line"></div></div></center>';
        html += "<div id='sep' " + styleSep + "></br></div>"
        html += "<div id='tableSkills' style='margin: 0 auto; display:" + styleTable + ";'>"
        html += '<div style="text-align:center;"><label class="stx-checkitem" style="display:inline-flex;"><input type="checkbox" id="show_power_box" style="display:block;"> Show Power/Box</label></div>'
        html += "<table id='tableSkills_data' style='margin: 0 auto; border-collapse:collapse;font-size: 1.2em;'><thead style='margin: 0 auto; background-color: " + GM_getValue("bg_native") + ";'><tr>";
        html += `<td style='padding: 5px 7px; color: white; font-weight: bold;'>Line</td>`;
        sSkillNames.forEach(val => {
            html += `<td style='padding: 5px 7px; color: white; font-weight: bold;'>${val}</td>`;
        });
        html += `<td style='padding: 5px 7px; color: white; font-weight: bold;'>AVG</td>`;
        html += "</tr></thead><tbody style='background-color:white;'>";


        [l1, l2, l3, l4, p1, p2, b1, b2, gk].forEach((line, lineIndex) => {
            playersNum = 5
            if (lineIndex === 8) { playersNum = 1 }
            if (line[0] > 0) {
                let hiddenStyle = (lineIndex >= 4 && lineIndex <= 7) ? "display: none;" : "";
                html += `<tr style='${hiddenStyle}'>`;
                html += `<td style='padding: 5px 7px;'>${linesName[lineIndex]}</td>`;
                line.forEach(val => {
                    html += `<td style='padding: 5px 7px;'>${Math.round((val / playersNum) * 100) / 100}</td>`;
                });
                html += "</tr>";
            }
        });


        html += "<tr>";
        html += `<td style='padding: 5px 7px;'>Total (-GK)</td>`;
        totalSkillsNoGK.forEach(val => {
            html += `<td style='padding: 5px 7px;'>${Math.round((val / totalPlayersNoGK) * 100) / 100}</td>`;
        });
        html += `<td style='padding: 5px 7px;'>${Math.round((totalSkillsSUMNoGK / totalPlayersNoGK) * 100) / 100}</td>`;
        html += "</tr>";



        html += "<tr>";
        html += `<td style='padding: 5px 7px;'>Total</td>`;
        totalSkills.forEach(val => {
            html += `<td style='padding: 5px 7px;'>${Math.round((val / totalPlayers) * 100) / 100}</td>`;
        });
        html += `<td style='padding: 5px 7px;'>${Math.round((totalSkillsSUM / totalPlayers) * 100) / 100}</td>`;
        html += "</tr>";




        html += "</tbody></table></div></center></div>";
        //document.getElementById("formation-container").innerHTML+=html
        document.getElementById("formation-container").insertAdjacentHTML('beforeend', html);
        document.getElementById("moreInfo").addEventListener('click', function () {
            document.getElementById("moreInfo").classList.toggle('active');

            if (document.getElementById("moreInfo").classList.contains("active")) {
                document.getElementById("line2").style.transform = 'rotateZ(0deg)';
                document.getElementById("line1").style.transform = 'rotateZ(180deg)';
                document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
                $('#sep').fadeIn(1);
                $('#tableSkills').fadeIn('slow');
                $('#showMenu').fadeIn('slow');
                GM_setValue("showSkillsResumeTemp", true)
            } else {
                document.getElementById("line2").style.transform = 'rotateZ(45deg)';
                document.getElementById("line1").style.transform = 'rotateZ(-45deg)';
                document.getElementById("moreInfo").style.transform = 'rotateZ(45deg)';
                $('#sep').fadeOut('slow');
                $('#tableSkills').fadeOut('slow');
                $('#showMenu').fadeOut('slow');
                GM_setValue("showSkillsResumeTemp", false)
            }

        });



        if (GM_getValue("showSkillsResumeTemp") === true) {
            document.getElementById("line2").style.transform = 'rotateZ(0deg)';
            document.getElementById("line1").style.transform = 'rotateZ(180deg)';
            document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
        }



        document.getElementById("show_power_box").addEventListener("change", function () {
            const table = document.getElementById("tableSkills_data");
            const rowsToToggle = [5, 6, 7, 8];

            rowsToToggle.forEach(index => {
                const row = table.rows[index];
                if (row) {
                    row.style.display = this.checked ? "" : "none";
                }
            });
        });



    }
    function tactisSkillsResume(playersMap, sSkillNames) {
        if (document.getElementById("skillsTable")) { document.getElementById("skillsTable").remove() }
        let totalSkills = Array(12).fill(0);
        let posBySkills = { st: Array(12).fill(0), mf: Array(12).fill(0), de: Array(12).fill(0), gk: Array(12).fill(0) };
        let grandTotal = 0;
        let playersNum = 0;
        let playersByPos = { st: 0, mf: 0, de: 0, gk: 0 };

        const elements = document.querySelectorAll('[id*="drag_n_"]:not(.substitute)');
        elements.forEach(el => {
            let id = el.id.replace("drag_n_", "");
            let y_ = parseInt(el.style.top.replace("px", ""));

            let pos = "mf";
            if (y_ < 103) pos = "st";
            if (y_ > 204) pos = "de";
            if (y_ > 300) pos = "gk";

            let skills = playersMap.get(id).skills;
            skills.forEach((val, i) => {
                if (i < 12) {
                    totalSkills[i] += val;
                    posBySkills[pos][i] += val;
                    if (i > 0) grandTotal += val;
                }
            });

            playersNum++;
            playersByPos[pos]++;
        });
        let styleIcon = ""
        let styleSep = " style='display:none;'";
        let styleTable = "none"
        if (GM_getValue("showSkillsResumeTemp") === true) {
            styleIcon = " active"
            styleSep = "style='padding-top:5px;'";
            styleTable = "table"
        }

        let html = "<div id='skillsTable'>"
        html += '<div id="moreInfo" class="expandable-icon' + styleIcon + '" style="margin: 0 auto; cursor:pointer; background-color:' + GM_getValue("bg_native") + ';"><div id="line1" class="line"></div><div  id="line2" class="line"></div></div></center>';
        html += "<div id='sep' " + styleSep + "></br></div>"
        html += "<table id='tableSkills' style='margin: 0 auto; display:" + styleTable + "; border-collapse:collapse;font-size: 1.2em;'><thead style='margin: 0 auto; background-color: " + GM_getValue("bg_native") + ";'><tr>";

        html += `<td style='padding: 5px 7px; color: white; font-weight: bold;'>Pos</td>`;
        sSkillNames.forEach(val => {
            html += `<td style='padding: 5px 7px; color: white; font-weight: bold;'>${val}</td>`;
        });
        html += `<td style='padding: 5px 7px; color: white; font-weight: bold;'>SUM</td>`;
        html += "</tr></thead><tbody style='background-color:white;'>";

        // Fila total
        const posRows = [
            { label: "Gk", skills: posBySkills.gk, num: playersByPos.gk },
            { label: "De", skills: posBySkills.de, num: playersByPos.de },
            { label: "Mf", skills: posBySkills.mf, num: playersByPos.mf },
            { label: "St", skills: posBySkills.st, num: playersByPos.st },
            { label: "All", skills: totalSkills, num: playersNum },
        ];

        posRows.forEach(({ label, skills, num }) => {
            if (num === 0) return;
            const rowGrandTotal = skills.slice(1).reduce((a, b) => a + b, 0);
            html += "<tr>";
            html += `<td style='padding: 5px 7px; font-weight:bold;'>${label}</td>`;
            skills.forEach(val => {
                html += `<td style='padding: 5px 7px;'>${Math.round((val / num) * 100) / 100}</td>`;
            });
            html += `<td style='padding: 5px 7px;'>${Math.round((rowGrandTotal / num) * 100) / 100}</td>`;
            html += "</tr>";
        });

        html += "</tbody></table></center></div>";
        //document.getElementById("formation-container").innerHTML+=html
        document.getElementById("formation-container").insertAdjacentHTML('beforeend', html);


        if (GM_getValue("showSkillsResumeTemp") === true) {
            document.getElementById("line2").style.transform = 'rotateZ(0deg)';
            document.getElementById("line1").style.transform = 'rotateZ(180deg)';
            document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
        }

        document.getElementById("moreInfo").addEventListener('click', function () {
            document.getElementById("moreInfo").classList.toggle('active');

            if (document.getElementById("moreInfo").classList.contains("active")) {
                document.getElementById("line2").style.transform = 'rotateZ(0deg)';
                document.getElementById("line1").style.transform = 'rotateZ(180deg)';
                document.getElementById("moreInfo").style.transform = 'rotateZ(0deg)';
                $('#sep').fadeIn(1);
                $('#tableSkills').fadeIn('slow');
                $('#showMenu').fadeIn('slow');
                GM_setValue("showSkillsResumeTemp", true)
            } else {
                document.getElementById("line2").style.transform = 'rotateZ(45deg)';
                document.getElementById("line1").style.transform = 'rotateZ(-45deg)';
                document.getElementById("moreInfo").style.transform = 'rotateZ(45deg)';
                $('#sep').fadeOut('slow');
                $('#tableSkills').fadeOut('slow');
                $('#showMenu').fadeOut('slow');
                GM_setValue("showSkillsResumeTemp", false)
            }

        });

    }
    //Insert financial team data on market
    async function insertFinancialData(el) {
        let cont = 0;
        const links = el.querySelectorAll('a[href*="tid="]');
        for (const link of [...links].slice(1)) {
            const url = new URL(link.href);
            const tid = url.searchParams.get("tid");
            let flag = false
            if (cont === 0) {
                flag = link.parentNode.querySelector("[id^='economyRating']") !== null
            } else {
                flag = link.closest(".clippable").querySelector("[id^='economyRating']") !== null
            }

            if (!flag) {
                let rating = await getTeamFinancialRating(tid);
                let color = getFinanceColor(rating)
                let styl = "style='border: 1px solid black; background-color: " + color + "; display: inline-block; width: 1.5em; height: 1.2em; border-radius: 3px; font-size: 0.9em; font-weight: bold; color: white; text-align: center; line-height: 1.2em;'"

                if (cont === 0) {
                    link.insertAdjacentHTML("beforebegin", "<span " + styl + " id='economyRating'>" + rating + "</span> ");

                } else {
                    link.previousElementSibling.insertAdjacentHTML("beforebegin", "<span " + styl + " id='economyRating'>" + rating + "</span> ");
                }
            }
            cont++;
        }
        GM_setValue("TMplayersFinancesData_" + window.sport, JSON.stringify([...teamFinancesCache]));
    }
    //Notify in-game
    async function notifyBids(){
        if (GM_getValue("notifications_own-players"+window.sport) === undefined) GM_setValue("notifications_own-players"+window.sport, true);
        if (GM_getValue("notifications_outbids"+window.sport) === undefined) GM_setValue("notifications_outbids"+window.sport, true);
        if (GM_getValue("notifications_deadline"+window.sport) === undefined) GM_setValue("notifications_deadline"+window.sport, true);
        if (GM_getValue("notifications_deadline_minutes"+window.sport) === undefined) GM_setValue("notifications_deadline_minutes"+window.sport, "15");
        let deadline_mins=parseInt(GM_getValue("notifications_deadline_minutes"+window.sport))
        let doc=await getBids("your-bids")
        let username= GM_getValue("stx_u","")
        doc.querySelectorAll('[name*="yourbids___title_"]').forEach(el => {
            let bid_id= el?.getAttribute("name").replace("yourbids___title_", "");
            let bid_body=doc.getElementById("yourbids___body_"+bid_id)
            let img = el?.querySelector('img[src*="icon_deadline.gif"]');
            let siguienteTd = img?.closest("td")?.nextElementSibling;
            let deadlineText=siguienteTd?.textContent
            let [fecha, hora] = deadlineText.split(" ");
            let [dia, mes, anho] = fecha.split("-");
            let [hh, mm] = hora.split(":");
            let fechaDate = new Date(anho, mes - 1, dia, hh, mm);
            let actual_user_=bid_body?.querySelector('a[href*="p=profile"][href*="uid="]');
            let actual_user=actual_user_?.textContent
            let enlace = el?.querySelector(
                'a[href*="/?p=transfer"][href*="sub=players"]'
            );

            if(enlace){
                let obj
                let u = enlace
                    ? new URL(enlace.href, window.location.origin).searchParams.get("u")
                    : null;
                if (bids.has(u)) {
                    obj=bids.get(u)
                }else{
                    obj={player_id:u,player_name:enlace.textContent,outbid:false,deadline:false,deadline_date:fechaDate}
                    bids.set(u,obj)
                }
                let deadlineDate = new Date(bids.get(u).deadline_date);
                if (new Date() < deadlineDate) {
                    if(GM_getValue("notifications_outbids"+window.sport)){
                        //NOTIFY OUTBID
                        if((username!==actual_user)&&(obj.outbid===false)){
                            openOutbidPopup(obj.player_id,obj.player_name,-1,"outbid","");
                            //obj.outbid=true
                        }
                        if(username===actual_user){
                            obj.outbid=false
                        }
                    }

                    if(GM_getValue("notifications_deadline"+window.sport)){
                        //NOTIFY DEADLINE
                        let ahora = new Date();
                        let diffMs = fechaDate - ahora;
                        let mins = deadline_mins * 60 * 1000;
                        if (diffMs > 0 && diffMs < mins) {
                            if(obj.deadline===false){
                                openOutbidPopup(obj.player_id,obj.player_name,-1,"deadline","");
                                //obj.deadline=true
                            }
                        }
                    }
                    obj["deadline_date"]=fechaDate
                    bids.set(obj.player_id,obj)
                    //GM_setValue("bids" + window.sport,JSON.stringify([...bids]));
                    saveBid(obj.player_id, (freshObj) => {
                        Object.assign(freshObj, obj);
                    },obj);
                }
            }



        })

        if(GM_getValue("notifications_own-players"+window.sport)){
            doc=await getBids("your-players")
            doc.querySelectorAll('[name*="yourplayer_title_"]').forEach(el => {
                let bid_id= el?.getAttribute("name").replace("yourplayer_title_", "");
                let bid_body=doc.getElementById("yourplayer_body_"+bid_id)
                let img = el?.querySelector('img[src*="icon_deadline.gif"]');
                let siguienteTd = img?.closest("td")?.nextElementSibling;
                let deadlineText=siguienteTd?.textContent
                let [fecha, hora] = deadlineText.split(" ");
                let [dia, mes, anho] = fecha.split("-");
                let [hh, mm] = hora.split(":");
                let fechaDate = new Date(anho, mes - 1, dia, hh, mm);
                //let bidders=bid_body?.querySelectorAll('a[href*="p=profile"][href*="uid="]');
                let bidders=bid_body?.querySelectorAll('a');
                let enlace = el?.querySelector(
                    'a[href*="/?p=transfer"][href*="sub=players"]'
                );
                let obj
                //NOTIFY OWN
                if(enlace){

                    let obj
                    let u = enlace
                        ? new URL(enlace.href, window.location.origin).searchParams.get("u")
                        : null;
                    if (bids.has(u)) {
                        obj=bids.get(u)
                    }else{
                        obj={player_id:u,player_name:enlace.textContent,own:false,outbid:false,deadline:false,deadline_date:fechaDate}
                        bids.set(u,obj)
                    }
                    let deadlineDate = new Date(bids.get(u).deadline_date);
                    if (new Date() < deadlineDate) {
                        if((bidders.length>0) && (obj.own===false)){
                            openOutbidPopup(obj.player_id,obj.player_name,-1,"own","");
                            //obj.own=true
                        }else{
                            if (bids.has(u)) {
                                obj=bids.get(u)
                            }else{
                                obj={player_id:u,player_name:enlace.textContent,own:false}
                            }
                        }
                        obj["deadline_date"]=fechaDate
                        bids.set(obj.player_id,obj)
                        saveBid(obj.player_id, (freshObj) => {
                            Object.assign(freshObj, obj);
                        },obj);
                        //GM_setValue("bids" + window.sport,JSON.stringify([...bids]));
                    }
                }
            })
        }
        let days=2
        /*let toChange=false;
        bids.forEach((obj, key)=> {
            if (new Date() > new Date(new Date(obj.deadline_date).getTime() + days * 24 * 60 * 60 * 1000)){
                bids.delete(key)
                toChange=true;
            }

        });
        if(toChange){
            GM_setValue("bids" + window.sport,JSON.stringify([...bids]));
        }*/

        let keysToDelete=[];
        bids.forEach((obj, key)=> {
            if (new Date() > new Date(new Date(obj.deadline_date).getTime() + days * 24 * 60 * 60 * 1000)){
                keysToDelete.push(key);
            }
        });
        if(keysToDelete.length > 0){
            let freshBids = new Map(JSON.parse(GM_getValue("bids"+window.sport, "[]")));
            keysToDelete.forEach(key => freshBids.delete(key));
            bids = freshBids;
            GM_setValue("bids" + window.sport,JSON.stringify([...bids]));
        }


    }
    //Sale players on league
    async function onSalePlayers() {
        const CONCURRENCY_PER_TEAM = Infinity;
        const idsBuscados = new Set();
        const a = document.getElementById("league_tab_table");
        const li = a.closest("li");
        const id = li.getAttribute("aria-controls");

        let as = document.getElementById(id).querySelectorAll("a");
        let main_divs = document.getElementById(id).querySelectorAll(".mainContent");

        let loader = `<div style='text-align:center;'>
  <div id='hp_loader' style='width:100%; margin:0 auto;'>
    <div style='text-align:center;'><b>Refreshing Market Info...</b></div>
    <div id='loader' class='loader-${window.sport}' style='height:1em; width:50%; margin:0 auto;'></div>
  </div></div>
`;
        main_divs[main_divs.length-1].insertAdjacentHTML('beforeend', loader);

        let tids = [];
        for (const a of as) {
            let href = a.href;
            if (href.includes("&tid=")) {
                let tid = new URL(href).searchParams.get("tid");
                tids.push(tid);
                idsBuscados.add(parseInt(tid));
            }
        }
        let style=""
        if (window.stx_device === "mobile") {
            style="max-width: 100%; overflow-x: auto; display: block; width:100%;"
        }
        let tableHtml = `
 <h2 class="subheader clearfix">Players on sale</h2>
 </br>
<div style="margin: 0 auto; text-align:center;">
  <div id="slider" style="display:none;align-items:center;gap:8px;margin-left:16px;vertical-align:middle;">
    <span id="toggle-label" style="font-size:13px;font-weight:700;color:#1a1a1a;font-family:Arial,sans-serif;">Teams</span>
    <label style="position:relative;display:inline-block;width:44px;height:22px;cursor:pointer;">
        <input type="checkbox" id="teams-users-toggle" style="opacity:0;width:0;height:0;position:absolute;">
        <span id="toggle-track" style="position:absolute;inset:0;background:${GM_getValue("bg_native")};
        border-radius:999px;border:2px solid #8a6200;transition:background .2s;"></span>
        <span id="toggle-thumb" style="position:absolute;top:4px;left:4px;width:14px;height:14px;
        background:#686e5f;border-radius:50%;
        box-shadow:0 1px 3px rgba(0,0,0,.4);transition:transform .2s;"></span>
    </label>
</div>
</div>
</br>
<table id="players-table" style="${style}" class="ntSearch">
    <thead>
        <tr>
            <th>Num</th>
            <th>Player</th>
            <th>Seller</th>
            <th>Buyer</th>
            <th>Age</th>
            <th>Value</th>
            <th>Bid</th>
            <th>Deadline</th>
            <th></th>
        </tr>
    </thead>
    <tbody id="players-tbody">
`;
        tableHtml += "</tbody></table>";
        main_divs[main_divs.length-1].insertAdjacentHTML('beforeend', tableHtml);

        let contPlayersTM = 1;
        const jugadoresCache = Array.from(tmPlayerLeagues.values())
            .filter(player => idsBuscados.has(player.teamId));

        jugadoresCache.forEach(player => {
            upsertPlayerRow(player, contPlayersTM++);
        });
        const seenPlayerIds = new Set();
        const perTeamJobs = tids.map(async (tid) => {
            const pids = await fetchPlayerIdsOnTeam(tid);
            if (pids.length === 0) return;

            const fetchDetail = async (pid) => {
                const player = await fetchPlayerDataTM(pid);
                if (player) {
                    tmPlayerLeagues.set(player.playerId, player);
                    if (idsBuscados.has(player.teamId) && !seenPlayerIds.has(player.playerId)) {
                        seenPlayerIds.add(player.playerId);
                        upsertPlayerRow(player, contPlayersTM++);
                    }
                }
                return player;
            };

            if (CONCURRENCY_PER_TEAM === Infinity) {
                return Promise.all(pids.map(fetchDetail));
            }
            return runWithConcurrency(pids, CONCURRENCY_PER_TEAM, fetchDetail);
        });

        await Promise.all(perTeamJobs);
        GM_setValue("tmPlayerLeagues" + window.sport, JSON.stringify([...tmPlayerLeagues]));
        const loaderEl = document.getElementById("hp_loader");
        if (loaderEl) loaderEl.remove();
        deleteTMMonitoredPlayers()
        sliderEventListeners()
        setTimeout(() => {
            document.getElementById("slider").style.display="inline-flex"
        }, 2000);



    }
    //Monitored teams
    async function onSalePlayersMonitors(insertHTML) {

        const CONCURRENCY_PER_TEAM = Infinity;
        if(insertHTML){
            let main_divs = document.getElementById("div-monitors")
            let loader = `<div style='text-align:center;'>
  <div id='hp_loader' style='width:100%; margin:0 auto;'>
    <div style='text-align:center;'><b>Refreshing Market Info...</b></div>
    <div id='loader' class='loader-${window.sport}' style='height:1em; width:50%; margin:0 auto;'></div>
  </div></div>
`;
            let checked=""
            if(GM_getValue("monitoredTeamsNotify",false)){
                checked="checked"
            }
            main_divs.insertAdjacentHTML('afterend', loader);
            let style=""
            if (window.stx_device === "mobile") {
                style="max-width: 100%; overflow-x: auto; display: block; width:100%;"
            }
            let tableHtml = `</br>
 <h2 class="subheader clearfix">Players on sale</h2>
 </br>
<div style="margin: 0 auto; text-align:center;">
 <button class="stx-btn-nt" id="showMonitoredTeams">Monitored Teams</button>
 </br>
 </br>
 <div style="display:inline-flex;">
 <label class="stx-checkitem" style="justify-content: center; font-weight: bold; font-size: 13px;"><input type="checkbox" id="monitoredTeamsNotify" ${checked}> Notifications</label>
 <div id="slider" style="display:none;align-items:center;gap:8px;margin-left:16px;vertical-align:middle;">
    <span id="toggle-label" style="font-size:13px;font-weight:700;color:#1a1a1a;font-family:Arial,sans-serif;">Teams</span>
    <label style="position:relative;display:inline-block;width:44px;height:22px;cursor:pointer;">
        <input type="checkbox" id="teams-users-toggle" style="opacity:0;width:0;height:0;position:absolute;">
        <span id="toggle-track" style="position:absolute;inset:0;background:${GM_getValue("bg_native")};
        border-radius:999px;border:2px solid #8a6200;transition:background .2s;"></span>
        <span id="toggle-thumb" style="position:absolute;top:4px;left:4px;width:14px;height:14px;
        background:#686e5f;border-radius:50%;
        box-shadow:0 1px 3px rgba(0,0,0,.4);transition:transform .2s;"></span>
    </label>
</div>
</div>
 </div>
 </br>
<table id="players-table" class="ntSearch" style="${style}">
    <thead>
        <tr>
            <th>Num</th>
            <th>Player</th>
            <th>Seller</th>
            <th>Buyer</th>
            <th>Age</th>
            <th>Value</th>
            <th>Bid</th>
            <th>Deadline</th>
            <th></th>
        </tr>
    </thead>
    <tbody id="players-tbody">
`;
            tableHtml += "</tbody></table>";
            main_divs.insertAdjacentHTML('afterend', tableHtml);
            sliderEventListeners()
            document.getElementById('showMonitoredTeams').addEventListener('click', () =>{
                    injectMonitoredTeamsModal();
                    openMonitoredTeamsModal();
                }
            );
            document.getElementById('monitoredTeamsNotify').addEventListener('click', () =>{
                    GM_setValue('monitoredTeamsNotify', document.getElementById('monitoredTeamsNotify').checked);
                }
            );
        }
        let tids = GM_getValue("monitoredTeams_" + window.sport, []).map(t => t.teamId);
        let idsBuscados = new Set(GM_getValue("monitoredTeams_" + window.sport, []).map(t => parseInt(t.teamId)));
        let contPlayersTM = 1;
        if(insertHTML){
            const jugadoresCache = Array.from(tmPlayerLeagues.values())
                .filter(player => idsBuscados.has(player.teamId));
            jugadoresCache.forEach(player => {
                upsertPlayerRow(player, contPlayersTM++);
            });
        }
        const seenPlayerIds = new Set();
        const perTeamJobs = tids.map(async (tid) => {
            const pids = await fetchPlayerIdsOnTeam(tid);
            if (pids.length === 0) return;
            const fetchDetail = async (pid) => {
                const player = await fetchPlayerDataTM(pid);
                if (player) {
                    tmPlayerLeagues.set(player.playerId, player);
                    if (idsBuscados.has(player.teamId) && !seenPlayerIds.has(player.playerId)) {
                        seenPlayerIds.add(player.playerId);
                        if(insertHTML){
                            upsertPlayerRow(player, contPlayersTM++);
                        }
                        if((!player.team_monitored)&&(GM_getValue("monitoredTeamsNotify",false))){openOutbidPopup(player.playerId,player.playerName,-1,"team_monitored",player.teamName)}
                    }
                }
                return player;
            };

            if (CONCURRENCY_PER_TEAM === Infinity) {
                return Promise.all(pids.map(fetchDetail));
            }
            return runWithConcurrency(pids, CONCURRENCY_PER_TEAM, fetchDetail);
        });

        await Promise.all(perTeamJobs);
        GM_setValue("tmPlayerLeagues" + window.sport, JSON.stringify([...tmPlayerLeagues]));
        const loaderEl = document.getElementById("hp_loader");
        if (loaderEl) loaderEl.remove();
        deleteTMMonitoredPlayers()
        if(insertHTML){
            setTimeout(() => {
                document.getElementById("slider").style.display="inline-flex"
            }, 2000);
        }
    }
    //Sale players on players page
    async function comparePlayerOnTeams(){
        let elementos1 = document.getElementsByClassName('playerContainer');
        let playersToCompare = await fetchTeamPlayers()
        let select= `<select class="statsxente" id="comparing_players" style="font-weight: bold; padding: 6px 3px; border-radius: 3px; color:${GM_getValue("color_native")}; background-color:${GM_getValue("bg_native")};">`
        select += playersToCompare
        select += '</select>';


        document.getElementById("player_navigation").insertAdjacentHTML('beforeend', "</br></br>"+select);

        for (let j = 0; j < elementos1.length; j++) {

            let skills = elementos1[j].querySelectorAll(".player_skills.player_skills_responsive")
            if(skills.length>0){

                let currentId=elementos1[j].querySelector('.player_id_span').textContent;

                let span11=elementos1[j].querySelector("span.player_icon_placeholder.monitor_add_link")
                let newSpan1 = document.createElement('span');
                newSpan1.innerHTML = `<span id="but_stx_compare_${currentId}" class="player_icon_placeholder bid_button" style='cursor:pointer;'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i class="fa-duotone fa-scale-balanced compare-icon"></i>
</span>
<span class="player_icon_text"></span></span></a></span>
`
                newSpan1.className = "player_icon_placeholder training_graphs1 " + window.sport;
                span11.after(newSpan1);




                (function (currentId, el) {
                    el.querySelector("#but_stx_compare_" + currentId).addEventListener('click', async function (e) {
                        let skillsTable = elementos1[j].querySelector('table.player_skills.player_skills_responsive');
                        let clase = "loader-" + window.sport
                        let txtToInsert =
                            "<div style='text-align:center;'>" +
                            "<div id='hp_loader_comparing" + currentId + "' style='width:50%; margin:0 auto;'>" +
                            "<div style='text-align:center;'><b>Loading...</b></div>" +
                            "<div id='loader' class='" + clase + "' style='height:15px;'></div>" +
                            "</div>" +
                            "</div>";

                        skillsTable.insertAdjacentHTML('afterend', txtToInsert);

                        e.preventDefault();
                        e.stopPropagation();
                        if (document.getElementById("player_comparing_" + currentId)) { document.getElementById("player_comparing_" + currentId).remove() }
                        let actual_id = document.getElementById("comparing_players").value
                        let test = await fetchPlayerTableSkills("https://www.managerzone.com/?p=players&pid=" + actual_id);
                        let skillsTablePlayer = test.querySelector('table.player_skills.player_skills_responsive');
                        let tableData
                        let tds = skillsTablePlayer.querySelectorAll("td.skillval");
                        let edad = 0, valor = 0, salario = 0, skillsTotal = 0, season = 0
                        let table = test.querySelector(".dg_playerview_info." + window.sport + " table");
                        let tr = table.querySelectorAll("tr")[0];
                        let td = tr.querySelectorAll("td")[0];
                        let strong = td.querySelector("strong");
                        edad = strong ? strong.textContent.trim() : null;
                        let trs = table.querySelectorAll("tr");
                        let start = 4;
                        let maxChecks = 5;
                        let index = 4;
                        for (let i = start; i < trs.length && i < start + maxChecks; i++) {
                            let tr = trs[i];
                            if (tr && tr.textContent.includes(GM_getValue("currency")) && !tr.querySelector('img')) {
                                break;
                            }
                            index++
                        }
                        tr = table.querySelectorAll("tr")[index];
                        td = tr.querySelectorAll("td")[0];
                        let span = td.querySelector("span");
                        valor = span ? span.textContent.trim() : null;
                        valor = valor.replace(GM_getValue("currency"), "")
                        valor = valor.replace(/\s+/g, '');
                        valor = formatNum(valor)
                        index++
                        tr = table.querySelectorAll("tr")[index];
                        if (tr.innerHTML.includes(GM_getValue("currency"))) {
                            td = tr.querySelectorAll("td")[0];
                            span = td.querySelector("span");
                            salario = span ? span.textContent.trim() : null;
                            salario = salario.replace(GM_getValue("currency"), "")
                            salario = salario.replace(/\s+/g, '');
                            salario = formatNum(salario)
                        } else {
                            salario = "Youth"
                        }
                        index++;
                        tr = table.querySelectorAll("tr")[index];
                        td = tr.querySelectorAll("td")[0];
                        span = td.querySelector("span.bold");
                        skillsTotal = span ? span.textContent.trim() : null;
                        tr = table.querySelectorAll("tr")[2];
                        td = tr.querySelectorAll("td")[0];
                        strong = td.querySelector("strong");
                        season = strong ? strong.textContent.trim() : null;
                        let icon = "fa-hockey-puck"
                        if (window.sport == "soccer") {
                            icon = "fa-futbol"
                        }
                        tableData = skillsTablePlayer.outerHTML
                        let font_size = "12px"
                        let bg = "#f7f6f2"
                        let infoGrid = `

<div style="padding:4px 4px 6px;font-family:sans-serif;">
  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;">

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-user"></i>
      <span style="font-size:11px;color:#AD4039;">Age</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${edad} (S:${season})</span>
    </div>


    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid ${icon}"></i>
      <span style="font-size:11px;color:#AD4039;">Skills Total</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${skillsTotal}</span>
    </div>

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-chart-line"></i>
      <span style="font-size:11px;color:#AD4039;">Value</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${valor}</span>
    </div>

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-coins"></i>
      <span style="font-size:11px;color:#AD4039;">Salary</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${salario}</span>
    </div>

  </div>
</div>`;

                        let playerName = test.querySelector('span.player_name');
                        let txt = "<div id='player_comparing_" + currentId + "' style='margin: 0 auto;'>"
                        txt += "<h2 style='margin-bottom: 1px; text-align: center; color:" + GM_getValue("color_native") + "; background-color: " + GM_getValue("bg_native") + "; border-radius:5px; text-shadow: 1px 1px black;'>"
                        txt += playerName.textContent + "</h2>"
                        txt += infoGrid
                        txt += tableData + "</div>"
                        skillsTable.insertAdjacentHTML('afterend',txt);
                        document.getElementById("hp_loader_comparing" + currentId).remove()

                    });
                })(currentId, elementos1[j]);

            }


        }


        document.getElementById("comparing_players").addEventListener("change", async function () {
            let elementos1 = document.querySelectorAll('div[id^="player_comparing_"]');
            for (let i = 0; i < elementos1.length; i++) {
                let el = elementos1[i]
                let currentId = el.id.replace('player_comparing_', '');
                let clase = "loader-" + window.sport
                let txtToInsert =
                    "<div style='text-align:center;'>" +
                    "<div id='hp_loader_comparing" + currentId + "' style='width:50%; margin:0 auto;'>" +
                    "<div style='text-align:center;'><b>Loading...</b></div>" +
                    "<div id='loader' class='" + clase + "' style='height:15px;'></div>" +
                    "</div>" +
                    "</div>";
                document.getElementById("player_comparing_" + currentId).innerHTML = txtToInsert;
            }

            let actual_id = document.getElementById("comparing_players").value
            let test = await fetchPlayerTableSkills("https://www.managerzone.com/?p=players&pid=" + actual_id);
            let skillsTablePlayer = test.querySelector('table.player_skills.player_skills_responsive');
            let tableData = skillsTablePlayer.outerHTML
            let playerName = test.querySelector('span.player_name');


            let table = test.querySelector(".dg_playerview_info." + window.sport + " table");
            let edad = 0, valor = 0, salario = 0, skillsTotal = 0, season = 0
            let tr = table.querySelectorAll("tr")[0];
            let td = tr.querySelectorAll("td")[0];
            let strong = td.querySelector("strong");
            edad = strong ? strong.textContent.trim() : null;

            let trs = table.querySelectorAll("tr");
            let start = 4;
            let maxChecks = 5;
            let index = 4;
            for (let i = start; i < trs.length && i < start + maxChecks; i++) {
                let tr = trs[i];
                if (tr && tr.textContent.includes(GM_getValue("currency"))) {
                    break;
                    index++
                }
            }


            tr = table.querySelectorAll("tr")[index];
            td = tr.querySelectorAll("td")[0];
            let span = td.querySelector("span");
            valor = span ? span.textContent.trim() : null;
            valor = valor.replace(GM_getValue("currency"), "")
            valor = valor.replace(/\s+/g, '');
            valor = formatNum(valor)
            index++;

            tr = table.querySelectorAll("tr")[index];
            if (tr.innerHTML.includes(GM_getValue("currency"))) {
                td = tr.querySelectorAll("td")[0];
                span = td.querySelector("span");
                salario = span ? span.textContent.trim() : null;
                salario = salario.replace(GM_getValue("currency"), "")
                salario = salario.replace(/\s+/g, '');
                salario = formatNum(salario)
            } else {
                salario = "Youth"
            }
            index++;

            tr = table.querySelectorAll("tr")[index];
            td = tr.querySelectorAll("td")[0];
            span = td.querySelector("span.bold");
            skillsTotal = span ? span.textContent.trim() : null;

            tr = table.querySelectorAll("tr")[2];
            td = tr.querySelectorAll("td")[0];
            strong = td.querySelector("strong");
            season = strong ? strong.textContent.trim() : null;
            let icon = "fa-hockey-puck"
            if (window.sport == "soccer") {
                icon = "fa-futbol"
            }
            tableData = skillsTablePlayer.outerHTML
            let font_size = "12px"
            let bg = "#f7f6f2"

            const infoGrid = `

<div style="padding:4px 4px 6px;font-family:sans-serif;">
  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;">

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-user"></i>
      <span style="font-size:11px;color:#AD4039;">Age</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${edad} (S:${season})</span>
    </div>


    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid ${icon}"></i>
      <span style="font-size:11px;color:#AD4039;">Skills Total</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${skillsTotal}</span>
    </div>

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-chart-line"></i>
      <span style="font-size:11px;color:#AD4039;">Value</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${valor}</span>
    </div>

    <div style="background:${bg};border:0.5px solid #e0e0e0;border-radius:8px;padding:8px 6px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;">
      <i style="font-size:15px;color:#336f93;" class="fa-solid fa-coins"></i>
      <span style="font-size:11px;color:#AD4039;">Salary</span>
      <span style="font-size:${font_size};font-weight:600;color:#111;line-height:1;">${salario}</span>
    </div>

  </div>
</div>`;






            elementos1 = document.querySelectorAll('div[id^="player_comparing_"]');
            for (let i = 0; i < elementos1.length; i++) {
                let el = elementos1[i]
                let currentId = el.id.replace('player_comparing_', '');
                let clase = "loader-" + window.sport
                let txtToInsert =
                    "<div style='text-align:center;'>" +
                    "<div id='hp_loader_comparing" + currentId + "' style='width:50%; margin:0 auto;'>" +
                    "<div style='text-align:center;'><b>Loading...</b></div>" +
                    "<div id='loader' class='" + clase + "' style='height:15px;'></div>" +
                    "</div>" +
                    "</div>";
                document.getElementById("player_comparing_" + currentId).innerHTML = txtToInsert;
                //let txt="<div id='player_comparing_"+currentId+"' style='margin: 0 auto;'><h2 style='text-align: center; color: "+GM_getValue("color_native")+"; background-color: "+GM_getValue("bg_native")+"; border-radius:5px; text-shadow: 1px 1px black;'>"+playerName.textContent+"</h2>"+tableData+"</div>"
                let txt = "<div id='player_comparing_" + currentId + "' style='margin: 0 auto;'>"
                txt += "<h2 style='margin-bottom: 1px; text-align: center; color:" + GM_getValue("color_native") + "; background-color: " + GM_getValue("bg_native") + "; border-radius:5px; text-shadow: 1px 1px black;'>"
                txt += playerName.textContent + "</h2>"
                txt += infoGrid
                txt += tableData + "</div>"
                document.getElementById("player_comparing_" + currentId).innerHTML = txt;
            }

        });



    }
    //Sort shortlist
    function transfersShortList(){
        let playersMap=new Map();
        let elementos1 = document.getElementsByClassName('playerContainer')
        for (let i = 0; i < elementos1.length; i++) {

            let playerName = elementos1[i].querySelector('span.player_name');
            let table = elementos1[i].querySelector(".dg_playerview_info." + window.sport + " table");
            let edad = 0, valor = 0, salario = 0, skillsTotal = 0, season = 0
            let tr = table.querySelectorAll("tr")[0];
            let td = tr.querySelectorAll("td")[0];
            let strong = td.querySelector("strong");
            edad = strong ? strong.textContent.trim() : null;
            if(edad.includes("cm")){edad=100}

            let trs = table.querySelectorAll("tr");
            let start = 4;
            let maxChecks = 5;
            let index = 4;
            for (let i = start; i < trs.length && i < start + maxChecks; i++) {
                let tr = trs[i];
                if (tr && tr.textContent.includes(GM_getValue("currency"))) {
                    break;
                    index++
                }
            }

            let rows = table.querySelectorAll("tr");
            tr = rows[index];
            while (tr && tr.querySelector("img")) {
                index++;
                tr = rows[index];
            }
            td = tr.querySelectorAll("td")[0];
            let span = td.querySelector("span");
            valor = span ? span.textContent.trim() : null;
            valor = valor.replace(GM_getValue("currency"), "")
            valor = valor.replace(/\s+/g, '');
            index++;

            tr = table.querySelectorAll("tr")[index];
            if (tr.innerHTML.includes(GM_getValue("currency"))) {
                td = tr.querySelectorAll("td")[0];
                span = td.querySelector("span");
                salario = span ? span.textContent.trim() : null;
                salario = salario.replace(GM_getValue("currency"), "")
                salario = salario.replace(/\s+/g, '');
            }
            index++;

            tr = table.querySelectorAll("tr")[index];
            td = tr.querySelectorAll("td")[0];
            span = td.querySelector("span.bold");
            skillsTotal = span ? span.textContent.trim() : 0;

            let dl = elementos1[i].querySelector('.bid_history_lite');
            let secondDd = dl?.querySelectorAll('dd')[1];
            let spanDd=secondDd?.querySelectorAll('span')[1];
            let date = new Date(1969, 0, 1);
            if(spanDd){
                let deadlineText=spanDd?.textContent
                let [fecha, hora] = deadlineText.split(" ");
                let [dia, mes, anho] = fecha.split("-");
                let [hh, mm] = hora.split(":");
                date = new Date(anho, mes - 1, dia, hh, mm);
            }

            let obj={player_name:playerName.textConnten,age:edad,value:valor,salary:salario,skills:skillsTotal,deadline:date}
            playersMap.set(elementos1[i].id,obj)

        }


        let txt=`<div class="tmstx-checkbox-row" style="display: inline-flex; padding-left: 5px;">
          <label for="tmstx-chk-deadline">Value</label>
          <select id="sort_select" class="statsxente" style="background-color: ${GM_getValue("bg_native")};
          padding: 6px 3px;
          border-radius: 3px;
          width: 9em;
          border-color:black;
          color: ${GM_getValue("color_native")};
          font-family: Roboto;
          font-weight: bold;
          font-size: revert;">
          <option value="deadline">Deadline</option>
           <option value="age">Age</option>
           <option value="value">Value</option>
           <option value="salary">Salary</option>
           <option value="skills">Total Skills</option>
          </select>


           <label for="tmstx-chk-deadline">Order</label>
          <select id="order_select" class="statsxente" style="background-color: ${GM_getValue("bg_native")};
          padding: 6px 3px;
          border-radius: 3px;
          width: 9em;
          border-color:black;
          color: ${GM_getValue("color_native")};
          font-family: Roboto;
          font-weight: bold;
          font-size: revert;">
           <option value="desc">Desc</option>
           <option value="asc">Asc</option>
          </select>

          <button class="stx-btn-nt" id="order-players" style="align-self: stretch; height:auto;">Sort</button>
          <button class="stx-btn-nt" id="clear" style="align-self: stretch; height:auto;">Clear</button>
        </div>`

        document.getElementById("players_container").insertAdjacentHTML('beforebegin', txt);

        let container=document.getElementById("players_container")


        document.getElementById("order-players").addEventListener("click", function() {
            let order = document.getElementById("order_select").value;
            let toSort = document.getElementById("sort_select").value;

            [...playersMap.keys()].forEach(id => {
                document.getElementById(id).classList.remove('hidden');
            });

            let sorted = [...playersMap.entries()].sort((a, b) =>
                order === 'asc'
                    ? a[1][toSort] - b[1][toSort]
                    : b[1][toSort] - a[1][toSort]
            );



            sorted.forEach(([id, data]) => {
                let el = document.getElementById(id);

                let shouldHide =
                    (toSort === 'deadline' && isEpochDate(data.deadline)) ||
                    (toSort === 'skills' && data.skills === 0);

                el.classList.toggle('hidden', shouldHide);
                container.appendChild(el);
            });
        });

        document.getElementById("clear").addEventListener("click", function() {
            [...playersMap.keys()].forEach(id => {
                document.getElementById(id).classList.remove('hidden');
            });
        });



    }


    //HANDLERS FUNCTIONS
    function handleClick(event) {



        if (document.getElementById("eloCompareCol")) {
            document.getElementById("trELOCompare").style.display = "none";
            let elems = document.getElementsByClassName("nice_table");
            let table = elems[0]
            let th = document.getElementById("eloCompareCol");
            let columnIndex = th.cellIndex;
            for (let i = 0; i < table.rows.length; i++) {
                let row = table.rows[i];
                if (row.cells.length > columnIndex) {
                    row.deleteCell(columnIndex);
                }
            }
        }

        if (document.getElementById("trTeamStats").style.display === "table-row") {
            document.getElementById("trTeamStats").style.display = "none";
        }

        let urlParams = new URLSearchParams(window.location.search);
        let elems = document.getElementsByClassName("nice_table");
        let tabla = elems[0]
        let filas = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");
        let thSegundo = tabla.querySelector("thead th:nth-child(2)");

        if (urlParams.get('fsid')) {
            thSegundo.style.width = "180px";
        } else {
            thSegundo.style.width = "250px";
        }


        for (let i = 0; i < filas.length; i++) {
            if (checkClassNameExists(filas[i], searchClassName)) {
                let celda = filas[i].cells[1];
                let team_data = extractTeamData(celda.getElementsByTagName("a"));
                let id = team_data[0]
                let celdas = filas[i].getElementsByTagName("td");
                let ultimaCelda = celdas[celdas.length - 2];
                let selects = document.getElementsByTagName('select');
                let index_select = 1;
                if (selects[index_select] === undefined) {
                    index_select = 0;
                }


                let selectedIndex = selects[index_select].selectedIndex;
                let selectedOption = selects[index_select].options[selectedIndex];
                let selectedText = selectedOption.text;



                let key_actual_league = "Top";
                if (selectedText.includes(".")) {
                    key_actual_league = selectedText.substring(0, 4)
                }

                let valor = 0;

                if (teams_data[id] === undefined) {
                    valor = 0
                } else {

                    let table_key = "";
                    let agg_value = 0;
                    let cat

                    switch (event.target.id) {
                        case 'idEquipo':
                            valor = teams_data[id][event.target.id]
                            break;
                        case 'edadTop11':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case 'edadSenior':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case 'edadSUB23':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case 'edadSUB21':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case 'edadSUB18':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case 'edadUPSenior':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case 'edadUPSUB23':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case 'edadUPSUB21':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case 'edadUPSUB18':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case 'edad':
                            valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                            break;
                        case "leagues":
                            table_key = "league"
                            agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            valor = "(" + teams_data[id]['league_' + key_actual_league] + '/' + agg_value + ")"
                            break;

                        case "world_leagues":
                            table_key = "world_league"
                            agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            valor = "(" + teams_data[id][table_key + '_' + key_actual_league] + '/' + agg_value + ")"
                            break;

                        case "youth_leagues":
                            cat = GM_getValue("actual_league_cat").toLowerCase()
                            table_key = "league_" + cat
                            agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            valor = "(" + teams_data[id][table_key + '_' + key_actual_league] + '/' + agg_value + ")"
                            break;

                        case "world_youth_leagues":
                            cat = GM_getValue("actual_league_cat").toLowerCase()
                            table_key = "world_league_" + cat
                            agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            valor = "(" + teams_data[id][table_key + '_' + key_actual_league] + '/' + agg_value + ")"
                            break;

                        case "leagues_all":
                            table_key = "league"
                            valor = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            break;


                        case "world_leagues_all":
                            table_key = "world_league"
                            valor = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            break;

                        case "youth_leagues_all":
                            table_key = "league_u23"
                            valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            table_key = "league_u21"
                            valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            table_key = "league_u18"
                            valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            break;

                        case "world_youth_leagues_all":
                            table_key = "world_league_u23"
                            valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            table_key = "world_league_u21"
                            valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            table_key = "world_league_u18"
                            valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            break;

                        case "federation_leagues":
                            table_key = "federation_league"
                            agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                            valor = agg_value
                            break;


                        default:
                            valor = new Intl.NumberFormat(window.userLocal).format(Math.round(teams_data[id][event.target.id]))
                            break;


                    }
                }

                ultimaCelda.innerHTML = valor;
            }
        }
        let checkboxes = document.querySelectorAll('.statsxente');
        let thead = tabla.querySelector('thead');
        let tr = thead.querySelectorAll('tr');
        let td = tr[0].querySelectorAll('th');
        td[td.length - 2].textContent = event.target.value;
        checkboxes.forEach(function (checkbox) {
            if (checkbox.id !== event.target.id) {
                checkbox.checked = false;
            }
        });
    }
    function handleClickClash(event) {
        let elems = document.getElementsByClassName("nice_table");
        let tabla = elems[0]
        let filas = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");
        let thSegundo = tabla.querySelector("thead th:nth-child(2)");
        thSegundo.style.width = "250px";
        for (let i = 0; i < filas.length; i++) {
            let celda = tabla.rows[i + 1].cells[1];
            let imagen = celda.querySelector('img');
            let url = new URL(imagen.src);
            let id = url.searchParams.get('fid');


            let celdas = filas[i].getElementsByTagName("td");
            let ultimaCelda = celdas[celdas.length - 2];

            let valor = 0;

            if (teams_data[id] === undefined) {
                valor = 0
            } else {
                if (event.target.id === "edad") {
                    valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                } else {
                    valor = new Intl.NumberFormat(window.userLocal).format(Math.round(teams_data[id][event.target.id]))
                }

            }

            ultimaCelda.innerHTML = valor;
        }
        let checkboxes = document.querySelectorAll('.statsxente');
        let thead = tabla.querySelector('thead');
        let tr = thead.querySelectorAll('tr');
        let td = tr[0].querySelectorAll('th');
        td[td.length - 2].textContent = event.target.value;
        checkboxes.forEach(function (checkbox) {
            if (checkbox.id !== event.target.id) {
                checkbox.checked = false;
            }
        });
    }
    function handleClickUserRank(event) {
        let tabla = document.getElementById("userRankTable");
        let filas = tabla.getElementsByTagName("tbody")[0].getElementsByTagName("tr");

        for (let i = 0; i < filas.length; i++) {
            let celda = filas[i].cells[3];
            let team_data = extractTeamData(celda.getElementsByTagName("a"));
            let id = team_data[0]
            let celdas = filas[i].getElementsByTagName("td");
            let ultimaCelda = celdas[celdas.length - 1];
            let selects = document.getElementsByTagName('select');
            let index_select = 1;
            if (selects[index_select] === undefined) {
                index_select = 0;
            }


            let selectedIndex = selects[index_select].selectedIndex;
            let selectedOption = selects[index_select].options[selectedIndex];
            let selectedText = selectedOption.text;



            let key_actual_league = "Top";
            if (selectedText.includes(".")) {
                key_actual_league = selectedText.substring(0, 4)
            }

            let valor = 0;

            if (teams_data[id] === undefined) {
                valor = 0
            } else {

                let table_key = "";
                let agg_value = 0;
                let cat

                switch (event.target.id) {
                    case 'edad':
                        valor = new Intl.NumberFormat(window.userLocal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(teams_data[id][event.target.id])
                        break;
                    case "leagues":
                        table_key = "league"
                        agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        valor = "(" + teams_data[id]['league_' + key_actual_league] + '/' + agg_value + ")"
                        break;

                    case "world_leagues":
                        table_key = "world_league"
                        agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        valor = "(" + teams_data[id][table_key + '_' + key_actual_league] + '/' + agg_value + ")"
                        break;

                    case "youth_leagues":
                        cat = GM_getValue("actual_league_cat").toLowerCase()
                        table_key = "league_" + cat
                        agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        valor = "(" + teams_data[id][table_key + '_' + key_actual_league] + '/' + agg_value + ")"
                        break;

                    case "world_youth_leagues":
                        cat = GM_getValue("actual_league_cat").toLowerCase()
                        table_key = "world_league_" + cat
                        agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        valor = "(" + teams_data[id][table_key + '_' + key_actual_league] + '/' + agg_value + ")"
                        break;

                    case "leagues_all":
                        table_key = "league"
                        valor = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        break;


                    case "world_leagues_all":
                        table_key = "world_league"
                        valor = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        break;

                    case "youth_leagues_all":
                        table_key = "league_u23"
                        valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        table_key = "league_u21"
                        valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        table_key = "league_u18"
                        valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        break;

                    case "world_youth_leagues_all":
                        table_key = "world_league_u23"
                        valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        table_key = "world_league_u21"
                        valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        table_key = "world_league_u18"
                        valor += teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        break;

                    case "federation_leagues":
                        table_key = "federation_league"
                        agg_value = teams_data[id][table_key + '_Top'] + teams_data[id][table_key + '_div1'] + teams_data[id][table_key + '_div2'] + teams_data[id][table_key + '_div3'] + teams_data[id][table_key + '_div4'] + teams_data[id][table_key + '_div5']
                        valor = agg_value
                        break;


                    default:
                        valor = new Intl.NumberFormat(window.userLocal).format(Math.round(teams_data[id][event.target.id]))
                        break;


                }
            }

            ultimaCelda.innerHTML = valor;

        }
        let checkboxes = document.querySelectorAll('.statsxente');
        let thead = tabla.querySelector('thead');
        let tr = thead.querySelectorAll('tr');
        let td = tr[0].querySelectorAll('th');
        td[td.length - 1].innerHTML = '<a href="#">' + event.target.value + '</a>'
        checkboxes.forEach(function (checkbox) {
            if (checkbox.id !== event.target.id) {
                checkbox.checked = false;
            }
        });
    }

    //FETCH FUNCTIONS
    function fetchPlayerTableSkills(link) {
        return new Promise((resolve, reject) => {
            fetch(link, {
                method: 'GET',
                credentials: 'include'
            })
                .then(response => response.text())
                .then(responseText => {
                    let parser = new DOMParser();
                    let doc = parser.parseFromString(responseText, 'text/html');
                    let player_cointainer = doc.getElementById("thePlayers_0");
                    if (!player_cointainer) {
                        reject(new Error("login" + document.getElementById("login_form_content") + " title: " + doc.title));
                        return;
                    }
                    resolve(player_cointainer);
                })
                .catch(error => {
                    reject(new Error("Error loading: " + link + " | " + error));
                });
        });
    }
    function fetchTeamPlayers() {
        let options = ""
        let sport_id = 2
        if (window.sport === "soccer") { sport_id = 1 }
        let link = "https://www.managerzone.com/xml/team_playerlist.php?sport_id=" + sport_id + "&team_id=" + GM_getValue(window.sport + "_team_id")
        return new Promise((resolve, reject) => {

                fetch(link, {
                    method: "GET",
                    credentials: 'include'
                })
                    .then(response => response.text())
                    .then(responseText => {
                        let parser = new DOMParser();
                        let xmlDoc = parser.parseFromString(responseText, "text/xml");
                        let players = xmlDoc.getElementsByTagName("Player");
                        for (let i = 0; i < players.length; i++) {
                            options += "<option style='font-weight:bold;' value='" + players[i].getAttribute("id") + "'>" + players[i].getAttribute("shirtNo") + ". " + players[i].getAttribute("name") + "</option>";
                        }
                        resolve(options)
                    })
                    .catch(() => {
                        reject("none");
                    });

            }
        );
    }
    function fetchSelects() {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: "GET",
                url: "https://statsxente.com/MZ1/Functions/tamper_selects.php?stx_u="+GM_getValue("stx_u","")+"&sport="+window.sport,
                headers: {
                    "Content-Type": "application/json"
                },
                onload: function (response) {
                    let jsonResponse = JSON.parse(response.responseText);
                    GM_setValue("posSelect_soccer", jsonResponse['posSelect_soccer'])
                    GM_setValue("statsSelect_soccer", jsonResponse['statsSelect_soccer'])
                    GM_setValue("statsTeamsSelect_soccer", jsonResponse["statsTeamSelect_soccer"])
                    GM_setValue("posSelect_hockey", jsonResponse['posSelect_hockey'])
                    GM_setValue("statsSelect_hockey", jsonResponse['statsSelect_hockey'])
                    GM_setValue("statsTeamsSelect_hockey", jsonResponse["statsTeamSelect_hockey"])
                    GM_setValue("minValues", jsonResponse["minValues"])
                    resolve(jsonResponse)
                },
                onerror: function () {
                    reject("none");
                }
            });
        });
    }
    function fetchExistsFL(id) {
        return new Promise((resolve, reject) => {

            GM_xmlhttpRequest({
                method: "GET",
                url: "https://statsxente.com/MZ1/Functions/tamper_check_fl.php?stx_u="+GM_getValue("stx_u","")+"&fl_id=" + id+"&sport="+window.sport,
                headers: {
                    "Content-Type": "application/json"
                },
                onload: function (response) {

                    let jsonResponse = JSON.parse(response.responseText);
                    resolve(jsonResponse)
                },
                onerror: function () {
                    reject("none");
                }
            });
        });
    }
    function fetchAgeRestriction(url) {
        return new Promise((resolve, reject) => {
            fetch(url, {
                method: "GET",
                credentials: 'include'
            })
                .then(response => response.text())
                .then(responseText => {
                    let parser = new DOMParser();
                    let doc = parser.parseFromString(responseText, "text/html");
                    let strongElements = doc.getElementsByTagName("b");
                    let nextSibling = strongElements[1].nextSibling;
                    try {
                        while (nextSibling && nextSibling.nodeName === "BR") {
                            nextSibling = nextSibling.nextSibling;
                        }

                        if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE) {
                            let age_restriction = nextSibling.textContent.trim();
                            resolve(age_restriction);
                        } else {
                            resolve("none");
                        }
                    } catch (error) {
                        reject("none");
                    }
                })
                .catch(() => {
                    reject("none");
                });
        });
    }
    function fetchCupAgeRestriction(url) {
        return new Promise((resolve, reject) => {

            fetch(url, {
                method: "GET",
                credentials: 'include'
            })
                .then(response => response.text())
                .then(responseText => {
                    let parser = new DOMParser();
                    try {
                        let doc = parser.parseFromString(responseText, "text/html")
                        let tables = doc.getElementsByTagName("table");

                        Array.from(tables).forEach((table) => {
                            if (table.querySelector("#set_default_tactic")) {
                                let tds = table.getElementsByTagName("td");
                                resolve(tds[5].innerHTML)
                            }
                        });
                        let table = tables[1]
                        let tds = table.getElementsByTagName("td");
                        resolve(tds[5].innerHTML)
                    } catch (error) {
                        reject("Error fetching age restriction");
                    }
                })
                .catch(() => {
                    reject("none");
                });
        });
    }
    function fetchExistPlayers(url) {
        return new Promise((resolve, reject) => {

            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                headers: {
                    "Content-Type": "application/json",
                    "Cookie": document.cookie
                },
                withCredentials: true,
                onload: function (response) {
                    let jsonResponse = JSON.parse(response.responseText);
                    resolve(jsonResponse)
                },
                onerror: function () {
                    reject("no");
                }
            });
        });
    }
    function fetchAndProcessPlayerData(link, skill, toChange, device) {
        return new Promise((resolve, reject) => {
                fetch(link, {
                    method: 'GET',
                    credentials: 'include'
                })
                    .then(response => response.text())
                    .then(responseText => {
                        let parser = new DOMParser();
                        let doc = parser.parseFromString(responseText, 'text/html');

                        let player_cointainer = doc.getElementById("thePlayers_0")

                        let elements = player_cointainer.querySelectorAll('.skillval');
                        elements.forEach(element => {
                            //let previousTd = element.previousElementSibling.previousElementSibling.previousElementSibling.previousElementSibling.previousElementSibling;
                            let previousTd = getPreviousElementByTag(element, "span", "skill_name")
                            let maxs = element.getElementsByClassName("maxed")
                            let clips = previousTd.getElementsByClassName("clippable")
                            let skill_name
                            if (clips.length === 0) {
                                let skills_ = previousTd.getElementsByClassName("skill_name")
                                skill_name = skills_[0].querySelectorAll("span")[0].innerHTML.trim()
                            } else {
                                skill_name = clips[0].innerText.trim()
                            }
                            if ((skill_name === skill.trim()) && (maxs.length > 0)) {

                                if (device !== "computer") {
                                    toChange.style.padding = "3px"
                                }
                                toChange.style.setProperty('background-color', '#db5d5d', 'important');
                                toChange.style.fontWeight = "bold"
                                toChange.style.borderRadius = "5px"
                            }


                        });
                        resolve("Done")
                    })
                    .catch(error => {
                        reject(error);
                    });

            }
        );

    }
    function fetchRequestTM(url, totalUrls) {
        return new Promise((resolve, reject) => {
            fetch(url, {
                method: "GET",
                credentials: 'include'
            })
                .then(response => response.json())
                .then(data => {
                    percent += Math.floor(100 / totalUrls);
                    document.getElementById("mz_progress_bar").style.width = percent + "%";
                    document.getElementById("mz_progress_text").textContent = percent + "%";
                    resolve(data);
                })
                .catch(e => reject(e));
        });
    }
    async function getDataPlayerTM(id) {
        if (playersCache.has(id)) {
            return playersCache.get(id);
        }
        try {
            const response = await fetch("https://www.managerzone.com/?p=players&pid=" + id, {
                method: "GET",
                credentials: "include"
            });
            const text = await response.text();
            let parser = new DOMParser();
            let doc = parser.parseFromString(text, "text/html");
            let divs = doc.querySelectorAll('.win_back');
            let withTable = Array.from(divs).filter(div =>
                div.querySelector('table')
            );
            let lastDiv = withTable[withTable.length - 1];
            let hasCurrency = lastDiv?.querySelector('thead').textContent?.includes(GM_getValue("currency"));
            if (!hasCurrency) {
                lastDiv = withTable[withTable.length - 2];
            }
            if (!lastDiv) return null;
            let table = lastDiv.querySelector('table');
            let rows = table.querySelectorAll('tr');
            let lastRow = rows[rows.length - 1];
            let tds = lastRow.querySelectorAll('td');
            let price = 0;
            if (tds[4].textContent !== "-") {
                price = parseFloat(tds[4].textContent.replace(/\s/g, "").replace("EUR", ""))
            }
            let age = doc
                .querySelector('.dg_playerview_info.soccer table tr td strong')
                ?.textContent
                ?.trim();
            let rowsIndex = [5, 6, 7];
            let index = rowsIndex.findIndex(n => doc.querySelector(`.dg_playerview_info.${window.sport} table tr:nth-child(${n}) td:first-child span`)?.textContent?.trim());
            let value = doc.querySelector(`.dg_playerview_info.${window.sport} table tr:nth-child(${rowsIndex[index]}) td:first-child span`)?.textContent?.trim();
            let salary = doc.querySelector(`.dg_playerview_info.${window.sport} table tr:nth-child(${rowsIndex[index] + 1}) td:first-child span`)?.textContent?.trim();
            value = value.replace(GM_getValue("currency"), "")
            value = value.replace(/\s+/g, '');
            value = parseInt(value)
            salary = salary.replace(GM_getValue("currency"), "")
            salary = salary.replace(/\s+/g, '');
            salary = parseInt(salary)
            let campus=true
            let campusSelector = doc.querySelectorAll(".fa-solid.fa-traffic-cone.tc-status-icon.tc-status-icon--disabled")
            if(campusSelector.length>0){campus=false}
            let fechaStr = tds[0].textContent.trim();
            let [dia, mes, anho] = fechaStr.split('-');
            let fecha = new Date(anho, mes - 1, dia);
            let hoy = new Date();
            let diff = hoy - fecha;
            let days = Math.floor(diff / (1000 * 60 * 60 * 24));
            let data = { "age": age, "days": days, "purchase_price": price, "value": value, "salary": salary,"campus":campus}
            playersCache.set(id, data)
            return data;
        } catch (err) {
            //console.warn("Error loading player " + id, err);
            throw err;
        }
    }
    function gmTMPlayerRequestOld(url) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                headers: { "Content-Type": "application/json", "Cookie": document.cookie },
                withCredentials: true,
                onload: function (response) {
                    resolve(response)
                },
                onerror: err => reject(err)
            });
        });
    }
    function gmTMPlayerRequest(teamId) {
        let sport=window.sport
        return new Promise((resolve, reject) => {
            const sportId = sport === "hockey" ? 2 : 1;
            const url = `https://www.managerzone.com/xml/manager_data.php?sport_id=${sportId}&team_id=${teamId}`;

            fetchXml(url)
                .then(xml => {
                    const data = {};
                    const userDataNodes = Array.from(xml.getElementsByTagName("UserData"));
                    const pendingLeagueLookups = [];

                    userDataNodes.forEach(userData => {
                        const teamNodes = Array.from(userData.getElementsByTagName("Team"));

                        teamNodes.forEach(teamNode => {
                            if (sport !== teamNode.getAttribute("sport")) return;

                            data.user_id = userData.getAttribute("userId");
                            data.sport = sport;
                            data.team_id = parseInt(teamNode.getAttribute("teamId"), 10);
                            data.team_name = teamNode.getAttribute("teamName");
                            data.username = userData.getAttribute("username");
                            data.league_id = parseInt(teamNode.getAttribute("seriesId"), 10);
                            data.league_name = teamNode.getAttribute("seriesName");
                            data.countryCode = (userData.getAttribute("countryShortname") || "").toLowerCase();
                            //data.country = paisesAbrev[data.countryCode];

                            pendingLeagueLookups.push(
                                getLeagueData(data.team_id, sportId, data.league_id).then(leagueData => {
                                    data.pos = leagueData ? leagueData.pos : null;
                                    data.points = leagueData ? leagueData.points : null;
                                })
                            );
                        });
                    });

                    Promise.all(pendingLeagueLookups)
                        .then(() => resolve(data))
                        .catch(reject);
                })
                .catch(reject);
        });
    }
    function getLeagueData(teamId, sportId, leagueId) {
        return new Promise((resolve, reject) => {
            const url = `https://www.managerzone.com/xml/team_league.php?sport_id=${sportId}&league_id=${leagueId}`;

            fetchXml(url)
                .then(xml => {
                    const teamNodes = Array.from(xml.getElementsByTagName("Team"));

                    for (const team of teamNodes) {
                        if (teamId === parseInt(team.getAttribute("teamId"), 10)) {
                            resolve({
                                pos: parseInt(team.getAttribute("pos"), 10),
                                points: parseInt(team.getAttribute("points"), 10),
                            });
                            return;
                        }
                    }

                    resolve(null); // mismo comportamiento que el PHP original si no encuentra el equipo
                })
                .catch(reject);
        });
    }
    async function getTeamFinancialRating(tid) {
        if (teamFinancesCache.has(tid)) {
            return teamFinancesCache.get(tid);
        }
        try {
            const response = await fetch("https://www.managerzone.com/?p=team&tid=" + tid, {
                method: "GET",
                credentials: "include"
            });
            const text = await response.text();
            let parser = new DOMParser();
            let doc = parser.parseFromString(text, "text/html");
            let spans = doc.querySelectorAll("span.financialWealthContainer");
            teamFinancesCache.set(tid, spans[0].textContent);
            return spans[0].textContent;
        } catch (err) {
            //console.warn("Error loading team finances " + tid, err);
            throw err;
        }
    }
    function getCurrencies() {

        if (GM_getValue("currencies") === undefined) {
            GM_xmlhttpRequest({
                method: "GET",
                url: "https://statsxente.com/MZ1/Functions/tamper_currencies.php",
                headers: {
                    "Content-Type": "application/json"
                },
                onerror: function () {
                    notifySnackBarError("Detailed Teams");
                },
                onload: function (response) {
                    let jsonResponse = JSON.parse(response.responseText);
                    GM_setValue("currencies", jsonResponse)
                    currencies = jsonResponse
                }
            });

        } else {
            currencies = GM_getValue("currencies");
        }


    }
    async function getTeamInfo(tid) {
        if (teamCache.has(tid)) {
            return teamCache.get(tid);
        }
        /*const response = await gmTMPlayerRequest(
            "https://statsxente.com/MZ1/Functions/tamper_tmuser.php?sport=" + window.sport + "&team_id=" + tid
        );
         const jsonResponse = JSON.parse(response.responseText);*/
        const jsonResponse = await gmTMPlayerRequest(tid);
        teamCache.set(tid, jsonResponse);
        return jsonResponse;
    }
    function trainingSkillsIndex() {
        return new Promise((resolve, reject) => {
            var link = "https://www.managerzone.com/ajax.php?p=trainingGraph&sub=getJsonTrainingSkills&sport=" + window.sport
            fetch(link, {
                method: "GET",
                credentials: 'include'
            })
                .then(response => response.text())
                .then(texto => {
                    let jsonStr = texto.trim().slice(1, -1);
                    let data = JSON.parse(jsonStr);

                    let skillIndex = new Map();

                    Object.entries(data).forEach(([key, skill]) => {
                        skillIndex.set(skill.graphIndex, skill.name)

                    });

                    resolve(skillIndex)

                })
                .catch(error => reject(error));
        });
    }
    async function getTrainingHistory(player_id) {
        var link = "https://www.managerzone.com/ajax.php?p=trainingGraph&sub=getJsonTrainingHistory&sport=" + window.sport + "&player_id=" + player_id
        let skills = new Map()
        for (let i = 1; i <= 12; i++) {
            let obj = getEmptySkillsDistrib(0)
            skills.set(skillIndex.get(i), obj)
        }

        const response = await fetch(link, {
            method: "GET",
            credentials: "include"
        });
        let texto = await response.text();

        if (texto === undefined) {
            return undefined;
        }
        let match = texto.match(/var\s+series\s*=\s*(\[[\s\S]*?\]);(?:\s*var|\s*$)/);
        let series = JSON.parse(match[1]);
        series.forEach((serie, index0) => {
            if (serie["showInNavigator"] === "true") {

                const dataArray = serie["data"];
                for (let i = 0; i < dataArray.length; i++) {
                    const data = dataArray[i];
                    //Gained
                    if (data["marker"]["symbol"].includes("bar_pos")) {
                        let texto = data["marker"]["symbol"];
                        let match = texto.match(/bar_pos_(\d+)/);
                        let numero = parseInt(match[1]);

                        let index = skillIndex.get(data["y"])
                        let aux = skills.get(index);
                        if (data["x"] > aux["green"]["last_time"]) {
                            aux["green"]["sk" + numero]++;
                            aux["green"]["all_time_sum"]++;
                            skills.set(index, aux)
                        }
                    }

                    if (data["marker"]["symbol"].includes("gained")) {
                        let aux = skills.get(data["name"]);
                        let aux1 = getEmptySkillsDistrib(0)
                        aux1["green"]["all_time_sum"] = aux["green"]["all_time_sum"]
                        aux1["green"]["last_time"] = data["x"]
                        skills.set(data["name"], aux1)

                    }

                    //Lost
                    if (data["marker"]["symbol"].includes("bar_neg")) {
                        let texto = data["marker"]["symbol"];
                        let match = texto.match(/bar_neg_(\d+)/);
                        let numero = parseInt(match[1]);
                        let index = skillIndex.get(data["y"])
                        let aux = skills.get(index);
                        if (data["x"] > aux["red"]["last_time"]) {
                            aux["green"]["all_time_sum"] = 0;
                            aux["red"]["sk" + numero]++;
                            aux["red"]["all_time_sum"]++;
                            skills.set(index, aux)
                        }
                    }

                    if (data["marker"]["symbol"].includes("lost")) {
                        let numero = 1
                        let aux = skills.get(data["name"]);
                        skills.set(data["name"], getEmptySkillsDistrib(aux["red"]["all_time_sum"]))
                        let aux1 = skills.get(data["name"]);
                        aux1["red"]["sk" + numero]++;
                        aux1["red"]["all_time_sum"]++;
                        aux1["red"]["last_time"] = data["x"]
                        skills.set(data["name"], aux1)
                    }
                }
            }
        });

        skills.forEach((valor, clave) => {
            let tr_data = getTrainingPercentage(valor, "green")
            valor["green"]['td'] = tr_data['td']
            valor["green"]['tp'] = tr_data['tp']

            let tr_data_red = getTrainingPercentage(valor, "red")
            valor["red"]['td'] = tr_data_red['td']
            valor["red"]['tp'] = tr_data_red['tp']

            skills.set(clave, valor)
        });

        return skills;
    }
    function getPlayerDataAPI(id) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: "GET",
                url: "https://statsxente.com/MZ1/API/player.php?sport=" + window.sport + "&format=json&player_id=" + id,
                headers: {
                    "Content-Type": "application/xml"
                },
                onload: function (r) {
                    try {
                        let data = JSON.parse(r.responseText);
                        resolve(data);
                    } catch (e) {
                        reject(e);
                    }
                },
                onerror: function (er) {
                    reject(er);
                }
            });
        });
    }
    function getTeamMatchStats(team_id, _pids) {
        return new Promise((resolve, reject) => {
            let cont = 0;
            let contXI = 0;
            let value = 0, salary = 0, age = 0;
            let nat = 0;
            let noNat = 0;
            let found = []
            let playersData = new Map();
            let pidsMap = new Map(_pids.map(player => [player.player_id, player.initial]));
            let pids = _pids.map(player => player.player_id);

            fetch("https://www.managerzone.com/xml/team_playerlist.php?sport_id=" + window.sport_id + "&team_id=" + team_id, {
                method: "GET",
                credentials: 'include'
            })
                .then(response => response.text())
                .then(async function (responseText) {
                    try {
                        let parser = new DOMParser();
                        let xmlDoc = parser.parseFromString(responseText, "text/xml");

                        let teamData = xmlDoc.getElementsByTagName("TeamPlayers");
                        let teamCurrency = teamData[0].getAttribute("teamCurrency");
                        let teamCountry = teamData[0].getAttribute("countryShortname");
                        let players = xmlDoc.getElementsByTagName("Player");

                        for (let i = 0; i < players.length; i++) {


                            if (pids.includes(players[i].getAttribute("id"))) {
                                found.push(players[i].getAttribute("id"))
                                if (pidsMap.get(players[i].getAttribute("id")) === true) {
                                    value += convertCurrency(
                                        players[i].getAttribute("value"),
                                        GM_getValue("currency"),
                                        teamCurrency
                                    );
                                    salary += convertCurrency(
                                        players[i].getAttribute("salary"),
                                        GM_getValue("currency"),
                                        teamCurrency
                                    );

                                    age += parseInt(players[i].getAttribute("age"));

                                    if (teamCountry === players[i].getAttribute("countryShortname")) {
                                        nat++;
                                    } else {
                                        noNat++;
                                    }
                                    contXI++;
                                }

                                playersData.set(parseInt(players[i].getAttribute("id")), parseInt(players[i].getAttribute("age")))
                                cont++;
                            }
                        }

                        let notFound = pids.filter(x => !found.includes(x));
                        let promises = notFound.map(id => getPlayerDataAPI(id));
                        let results = await Promise.all(promises);

                        for (let i = 0; i < results.length; i++) {


                            if (pidsMap.get(results[i]["idJugador"]) === true) {

                                value += convertCurrency(
                                    results[i]["valor"],
                                    GM_getValue("currency"),
                                    "EUR"
                                );

                                salary += convertCurrency(
                                    results[i]["salario"],
                                    GM_getValue("currency"),
                                    "EUR"
                                );
                                age += parseInt(results[i]["edad"]);

                                if (teamCountry === "") { //National Teams case
                                    nat++;
                                } else {
                                    if (teamCountry === results[i]["codPais"]) {
                                        nat++;
                                    } else {
                                        noNat++;
                                    }
                                }
                                contXI++;
                            }
                            playersData.set(parseInt(results[i]["idJugador"]), parseInt(results[i]["edad"]))
                            cont++
                        }

                        const toRet = {
                            value,
                            salary,
                            age: contXI ? age / contXI : 0,
                            nat,
                            noNat,
                            playersData
                        };

                        resolve(toRet);

                    } catch (err) {
                        reject(err);
                    }
                })
                .catch(function (err) {
                    reject(err);
                });

        });
    }
    function getPlayersForm() {
        let formMap = new Map();
        return new Promise((resolve, reject) => {
            fetch("https://www.managerzone.com/?p=players", {
                method: "GET",
                credentials: 'include'
            })
                .then(response => response.text())
                .then(responseText => {

                    let parser = new DOMParser();
                    let doc = parser.parseFromString(responseText, "text/html");

                    let elementos1 = doc.getElementsByClassName('playerContainer');
                    for (let i = 0; i < elementos1.length; i++) {
                        let id = elementos1[i].querySelector('.player_id_span').textContent;
                        let form = "ok"
                        let formSpan = elementos1[i].querySelector('.p_sublinks .player_icon_placeholder');
                        if (formSpan.innerHTML.includes("form-satisfied-icon")) {
                            form = "ok"
                        } else {
                            form = "ko"
                        }
                        formMap.set(id, form)
                    }
                    resolve(formMap)
                })
                .catch(err => {
                    reject(err);
                });

        });


    }
    function getMatchAgeRestriction(url) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                headers: {
                    "Content-Type": "application/json",
                    "Cookie": document.cookie
                },
                withCredentials: true,
                onload: function (response) {
                    let jsonResponse = JSON.parse(response.responseText);
                    resolve(jsonResponse["age"])
                },
                onerror: function () {
                    reject("none");
                }
            });
        });
    }
    function getNTPlayerData(ntid, player_id, type) {
        let link = `https://www.managerzone.com/ajax.php?p=nationalTeams&sub=search&ntid=${ntid}&type=national_team&pid=${player_id}&sport=${window.sport}`
        return new Promise((resolve, reject) => {
            fetch(link, {
                method: "GET"
            })
                .then(response => response.text())
                .then(responseText => {
                    let parser = new DOMParser();
                    let doc = parser.parseFromString(responseText, "text/html");
                    if (type === "all") {
                        resolve(doc.querySelector(".playerContainer"));
                    } else {
                        let el = doc.querySelector(".playerContainer")
                        resolve(el.querySelector(".player_skills.player_skills_responsive"))
                    }
                })
                .catch(error => {
                    reject(error)
                });

        });
    }
    async function insertUsersTMMonitors(){
        const table = document.getElementById("players-table");
        const rows = [...table.querySelectorAll("tbody tr")];
        const tidFromImg = img => new URL(img.src).searchParams.get("team_id");

        const uniqueTids = [...new Set(rows.flatMap(row => {
            const imgs = row.querySelectorAll('img[src*="badge.php"]');
            return [...imgs].map(tidFromImg).filter(Boolean);
        }))];

        const teamCache = {};
        await Promise.all(uniqueTids.map(async tid => {
            teamCache[tid] = await resolveTeamInput(tid, true);
        }));
        let cont=0
        rows.forEach(row => {
            const teamCells = [...row.querySelectorAll('td[id^="teams_td_"]')];
            teamCells.forEach(td => {
                const img = td.querySelector('img[src*="badge.php"]');
                const newTd = document.createElement("td");
                newTd.style.cssText = "max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:black;";

                if (!img) {
                    newTd.id = "users_td_" + cont;
                    newTd.textContent = "-"
                    cont++;
                } else {
                    const tid = tidFromImg(img);
                    const info = teamCache[tid] || {};
                    newTd.id = "users_td_" + tid;
                    newTd.innerHTML = `<img src="nocache-956/img/flags/15/${info.country?.toLowerCase() ?? "dc"}.png"
                    alt="" title="" width="15" height="15" style="vertical-align:middle"> ${info.user ?? td.textContent.trim()}`;
                }
                newTd.style.fontWeight="normal"
                td.after(newTd);
            });
        });
    }
    function getMarketPlayerData(player_id) {
        let link = `https://www.managerzone.com/?p=transfer&sub=players&u=${player_id}`
        return new Promise((resolve, reject) => {
            fetch(link, {
                method: "GET"
            })
                .then(response => response.text())
                .then(responseText => {
                    let parser = new DOMParser();
                    let doc = parser.parseFromString(responseText, "text/html");3
                    let container=doc.getElementById("thePlayers_0")
                    let data=container.querySelector(".floatLeft")
                    resolve(data)
                    /*if (type === "all") {
                        resolve(doc.querySelector(".playerContainer"));
                    } else {
                        let el = doc.querySelector(".playerContainer")
                        resolve(el.querySelector(".player_skills.player_skills_responsive"))
                    }*/
                })
                .catch(error => {
                    reject(error)
                });

        });
    }
    function getBids(key) {
        return new Promise((resolve, reject) => {
            fetch("https://www.managerzone.com/ajax.php?p=transfer&sub=" + key + "&sport=" + window.sport, {
                method: "GET"
            })
                .then(response => response.json())
                .then(data => {
                    let parser = new DOMParser();
                    let doc = parser.parseFromString(data['content'], "text/html");
                    resolve(doc)
                })
                .catch(error => {
                    reject(error)
                });

        });
    }
    function fetchTeamLoyalAndRetiring(team_id) {
        let link="https://www.managerzone.com/?p=players&tid="+team_id
        return new Promise((resolve, reject) => {
            fetch(link, {
                method: 'GET',
                credentials: 'include'
            })
                .then(response => response.text())
                .then(responseText => {
                    let parser = new DOMParser();
                    let doc = parser.parseFromString(responseText, 'text/html');
                    let player_container = doc.querySelectorAll(".dg_playerview_retire");
                    let player_container1 = doc.querySelectorAll(".mainContent.loyal_player_container");

                    let ret=player_container.length
                    if(ret>0){
                        ret=ret/2
                    }
                    teams_data[team_id]["retiring"]=ret
                    teams_data[team_id]["loyal"]=player_container1.length
                    resolve(player_container);
                })
                .catch(error => {
                    reject(new Error("Error loading: " + link + " | " + error));
                });
        });
    }
    async function runWithConcurrency(items, limit, worker) {
        const results = new Array(items.length);
        let index = 0;

        async function next() {
            while (index < items.length) {
                const current = index++;
                results[current] = await worker(items[current]);
            }
        }

        const workers = Array.from({ length: Math.min(limit, items.length) }, () => next());
        await Promise.all(workers);
        return results;
    }
    async function fetchPlayerIdsOnTeam(team_id) {
        let link = "https://www.managerzone.com/?p=players&tid=" + team_id;
        try {
            const response = await fetch(link, {
                method: 'GET',
                credentials: 'include'
            });
            const text = await response.text();
            let parser = new DOMParser();
            let doc = parser.parseFromString(text, 'text/html');
            let players_on_sale = doc.querySelectorAll(".special_player");

            const pids = [];
            for (const el of players_on_sale) {
                const a = el.closest("a");
                if (!a) continue;
                if (a.href.includes("transfer")) {
                    const url = new URL(a.href, window.location.origin);
                    const pid = url.searchParams.get("u");
                    if (pid) pids.push(pid);
                }
            }
            return pids;
        } catch (error) {
            //console.warn("Error loading: " + link, error);
            return [];
        }
    }
    async function fetchPlayerDataTM(player_id) {
        let link = "https://www.managerzone.com/?p=transfer&sub=players&u=" + player_id;
        try {
            const response = await fetch(link, {
                method: 'GET',
                credentials: 'include'
            });
            const text = await response.text();
            let parser = new DOMParser();
            let doc = parser.parseFromString(text, 'text/html');
            let container = doc.querySelector(".playerContainer");

            const headerDiv = container.querySelector(".subheader.clearfix > div[title]");
            const headerTitle = headerDiv.getAttribute("title");
            const headerMatch = headerTitle.match(/^(.+?)\s\((\d+)\)\s.+@\s(.+)$/);

            const playerName = headerMatch[1].trim();
            const playerId = parseInt(headerMatch[2], 10);
            const deadline = headerMatch[3].trim();

            const teamLink = container.querySelector("a[href*='p=team']");
            const teamName = teamLink.textContent.trim();
            const teamId = parseInt(teamLink.href.match(/tid=(\d+)/)[1], 10);

            const flagImg = container.querySelector("img[src*='/flags/']");
            const nationality = flagImg.src.match(/flags\/\d+\/(\w+)\.png/)[1];

            const allHelpButtons = container.querySelectorAll(".help_button");
            const totalAttrCell = allHelpButtons[allHelpButtons.length - 1];
            const infoTable = totalAttrCell.closest("table");
            const ageValue = infoTable.querySelector("tr:first-child strong").textContent.trim();
            const age = parseInt(ageValue, 10);

            const bidButton = container.querySelector(".bid_button");
            const bidTable = bidButton.closest("table");
            const bidCell = Array.from(bidTable.querySelectorAll("td"))
                .find(td => td.querySelector("strong"));
            const bidStrong = bidCell.querySelector("strong");
            const lastBid = parseInt(bidStrong.textContent.replace(/\D/g, ""), 10);

            const teamLinkBid = bidTable.querySelector('a[href*="tid="]');
            let bidderName = "-"
            let bidderId = "-"
            if(teamLinkBid!==null){
                bidderName = teamLinkBid.textContent.trim();
                bidderId = new URL(teamLinkBid.href).searchParams.get("tid");
            }

            const valueBox = container.querySelector(".box_dark:not(.scout_report_row)");
            const valueSpan = valueBox.querySelector("span[title$='"+GM_getValue("currency")+"']");
            const valueTitle = valueSpan.getAttribute("title");
            const playerValue = parseInt(valueTitle.replace(/\D/g, ""), 10);
            let team_monitored=false
            if (tmPlayerLeagues.has(parseInt(player_id))){

                team_monitored = tmPlayerLeagues.get(parseInt(player_id))?.team_monitored ?? false;
            }
            return {
                playerName,
                playerId,
                teamName,
                teamId,
                lastBid,
                age,
                nationality,
                playerValue,
                deadline,
                team_monitored,
                bidderName,
                bidderId
            };
        } catch (error) {
            //console.warn("Error loading: " + link, error);
            return null;
        }
    }


    //UTILS FUNCTIONS
    function saveBid(playerId, updateFn, defaultObj = null) {
        let freshBids = new Map(JSON.parse(GM_getValue("bids"+window.sport, "[]")));
        let obj = freshBids.get(playerId);
        if (!obj) {
            if (!defaultObj) return;
            obj = defaultObj;
            freshBids.set(playerId, obj);
        }
        updateFn(obj);
        bids = freshBids;
        GM_setValue("bids"+window.sport, JSON.stringify([...bids]));
    }
    function saveMonitoredTeamsBids(playerId, updateFn, defaultObj = null) {
        let freshTm = new Map(JSON.parse(GM_getValue("tmPlayerLeagues"+window.sport, "[]")));
        let player = freshTm.get(parseInt(playerId));
        if (!player) {
            if (!defaultObj) return;
            player = defaultObj;
            freshTm.set(parseInt(playerId), player);
        }
        updateFn(player);
        tmPlayerLeagues = freshTm;
        GM_setValue("tmPlayerLeagues"+window.sport, JSON.stringify([...tmPlayerLeagues]));
    }
    function isEpochDate(date) {
        return date instanceof Date &&
            date.getFullYear() === 1969 &&
            date.getMonth() === 0 &&
            date.getDate() === 1;
    }
    function getSavedSets() {
        return GM_getValue('savedTagSets', []);
    }
    function openOutbidPopup(playerId, playerName, autoclose = AUTOCLOSE, type = 'outbid',teamName='') {
        if(document.getElementById("toast_"+playerId+"_"+type)){return;}
        let cfg = TOAST_TYPES[type] || TOAST_TYPES.outbid;
        const tc = getOrCreateContainer();
        const toast = document.createElement('div');
        toast.className = 'mz-toast';
        toast.style.borderLeftColor = cfg.color;
        let showTeamName=false
        if(type==="team_monitored"){
            showTeamName=true
        }

        toast.innerHTML = `
    <div class="toast-top" id="toast_${playerId}_${type}">
      <span class="toast-label" style="color:${cfg.color}">${cfg.icon} ${cfg.label}</span>
      <button class="toast-close">✕</button>
    </div>
    <div class="toast-name">${playerName}</div>
   ${showTeamName ? `<div class="toast-team-name">${teamName}</div>` : ""}
    <div class="toast-id">ID: ${playerId}</div>
    <div class="toast-actions">
      <button class="toast-btn-view" style="border-color:${cfg.color}; color:${cfg.color}">Show Player</button>
    </div>
    ${autoclose !== -1 ? `<div class="toast-progress" style="background:${cfg.color}"></div>` : ''}
  `;

        toast.querySelector('.toast-btn-view').addEventListener('click', () => {
            if(type==="team_monitored"){
                let player = tmPlayerLeagues.get(parseInt(playerId));
                if (player) {
                    saveMonitoredTeamsBids(parseInt(playerId), (player) => {
                        player.team_monitored = true;
                    });
                }

            }else{
                let bid = bids.get(playerId);
                if (bid) {
                    saveBid(playerId, (bid) => {
                        if (type === 'outbid') bid.outbid = true;
                        else if (type === 'own') bid.own = true;
                        else if (type === 'deadline') bid.deadline = true;
                    },bid);
                }
            }
            ///setTimeout(function () {
            window.open(`https://www.managerzone.com/?p=transfer&sub=players&u=${playerId}`, '_blank');
            // }, 1000);
        });
        toast.querySelector('.toast-btn-view').addEventListener('mouseenter', function() {
            this.style.background = cfg.color;
            this.style.color = '#111';
        });
        toast.querySelector('.toast-btn-view').addEventListener('mouseleave', function() {
            this.style.background = 'none';
            this.style.color = cfg.color;
        });
        const timer = autoclose !== -1 ? setTimeout(() => removeToast(toast, timer), autoclose) : null;
        toast.querySelector('.toast-close').addEventListener('click', () => {
            if(type==="team_monitored"){
                let player = tmPlayerLeagues.get(parseInt(playerId));
                if (player) {
                    player.team_monitored=true
                }
                saveMonitoredTeamsBids(parseInt(playerId), (player) => {
                    player.team_monitored = true;
                });
            }else{
                let bid = bids.get(playerId);
                if (bid) {
                    /*if (type === 'outbid') bid.outbid = true;
                    else if (type === 'own') bid.own = true;
                    else if (type === 'deadline') bid.deadline = true;*/
                    saveBid(playerId, (bid) => {
                        if (type === 'outbid') bid.outbid = true;
                        else if (type === 'own') bid.own = true;
                        else if (type === 'deadline') bid.deadline = true;
                    },bid);
                }
            }
            removeToast(toast, timer);
        });

        tc.appendChild(toast);
        queue.push(toast);

        requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('visible')));
        updateCloseAllButton();
        if (autoclose !== -1) {
            const prog = toast.querySelector('.toast-progress');
            prog.style.transition = `width ${autoclose}ms linear`;
            requestAnimationFrame(() => requestAnimationFrame(() => prog.style.width = '0%'));
        }
    }
    function removeToast(toast, timer) {
        clearTimeout(timer);
        toast.classList.add('removing');
        setTimeout(() => {
            toast.remove();
            queue = queue.filter(t => t !== toast);
            updateCloseAllButton();
        }, 300);
    }
    function updateCloseAllButton() {
        const tc = document.getElementById('mz-toast-container');
        if (!tc) return;
        let btn = document.getElementById('mz-toast-close-all');
        const visible = queue.filter(t => !t.classList.contains('removing'));
        if (visible.length > 1) {
            if (!btn) {
                btn = document.createElement('button');
                btn.id = 'mz-toast-close-all';
                btn.textContent = 'Close';
                btn.addEventListener('click', () => {
                    [...queue].forEach(t => t.querySelector('.toast-close')?.click());
                });
            }
            tc.insertBefore(btn, tc.firstChild);
        } else {
            btn?.remove();
        }
    }
    function getOrCreateContainer() {
        let tc = document.getElementById('mz-toast-container');
        if (!tc) {
            tc = document.createElement('div');
            tc.id = 'mz-toast-container';
            document.body.appendChild(tc);
        }
        return tc;
    }
    function saveSets(sets) {
        GM_setValue('savedTagSets', sets);
    }
    function getActiveTags() {
        return [...document.querySelectorAll('#tag-container .tag span')].map(s => s.textContent);
    }
    function renderSavedPanel() {
        const panel = document.getElementById('saved-tags-panel');
        const sets = getSavedSets();
        panel.innerHTML = '';

        if (sets.length === 0) {
            panel.innerHTML = '<span style="color:#888; font-size:12px;">No saved tag sets yet.</span>';
            return;
        }

        sets.forEach((set, i) => {
            const item = document.createElement('div');
            item.style.cssText = 'display:flex; align-items:center; gap:4px; background:#fff; border:1px solid #b0c4ff; border-radius:16px; padding:3px 10px; cursor:pointer; font-size:12px;';
            item.innerHTML = `
            <span title="Load this set" style="cursor:pointer;"><img alt="" src="https://statsxente.com/MZ1/View/Images/tag.png" width="15" height="15"/> ${set.join(', ')}</span>
            <button title="Delete" style="background:none; border:none; cursor:pointer; color:#e05; font-size:11px; padding:0 2px;">✕</button>
        `;
            // click label → load tags
            item.querySelector('span').addEventListener('click', () => {
                set.forEach(t => addTag(t));
                document.getElementById('tag-container').style.display = 'flex';
                document.getElementById('tag-container').style.visibility = 'visible';
            });
            // click ✕ → delete set
            item.querySelector('button').addEventListener('click', (e) => {
                e.stopPropagation();
                if (!confirm(`¿Delete stored tag "${set.join(', ')}"?`)) return;
                const updated = getSavedSets();
                updated.splice(i, 1);
                saveSets(updated);
                renderSavedPanel();
            });
            panel.appendChild(item);
        });
    }
    function addTag(text) {
        const existing = [...document.querySelectorAll('#tag-container .tag span')].map(s => s.textContent);
        if (existing.includes(text)) return;
        const div = document.createElement('div');
        div.className = 'tag';
        div.innerHTML = `<span>${text}</span><button>✕</button>`;
        div.querySelector('button').addEventListener('click', () => {
            div.remove();
            const remaining = document.querySelectorAll('#tag-container .tag');
            if (remaining.length === 0) {
                document.getElementById('tag-container').style.display = 'none';
                document.getElementById('tag-container').style.visibility = 'hidden';
            }
            filterPlayers();
        });
        document.getElementById('tag-container').appendChild(div);
        filterPlayers();
    }
    function searchNTPlayers(){

        if(document.getElementById("searchDiv")){
            document.getElementById("searchDiv").remove()
        }

        if(document.getElementById("excludedDivs")){
            document.getElementById("excludedDivs").remove()
        }

        let clase = "loader-" + window.sport
        let loader =
            "</br>" +
            "<div id='nt_loader'>" +
            "<div style='text-align:center;'><b>Loading...</b></div>" +
            "<div id='loader' class='" + clase + "' style='height:25px'></div>" +
            "</div>";

        document.getElementById("stxFilterBar")
            ?.insertAdjacentHTML("afterend", loader);


        let txt=""

        let ntid = new URL(
            document.getElementById("searchForm").action,
            location.origin
        ).searchParams.get("ntid");

        GM_setValue("ntid",ntid)

        let excluded = new Map(JSON.parse(GM_getValue("excluded-"+window.sport+"-"+document.getElementById("type").value, "[]")));
        let filters = {
            sport:window.sport,
            currency:GM_getValue("currency","EUR"),
            ntid:ntid,
            ageMin:    parseInt(document.getElementById('stxAgeMin').value),
            ageMax:    parseInt(document.getElementById('stxAgeMax').value),
            minValue:  parseFloat(document.getElementById('stxMinValue').value) || 0,
            minSalary: parseFloat(document.getElementById('stxMinSalary').value) || 0,
            minCost:   parseFloat(document.getElementById('stxMinCost').value) || 0,
            orderBy:   document.getElementById('stxOrderBy').value,
            ntPlayers:    document.getElementById('ntPlayers').checked ? 1 : 0,
            u21ntPlayers:    document.getElementById('u21ntPlayers').checked ? 1 : 0,
            excluded:Array.from(excluded.keys())
        };

        GM_xmlhttpRequest({
            method: "POST",
            url: "https://statsxente.com/MZ1/Functions/tamper_national_teams_search.php",
            headers: {
                "Content-Type": "application/json"
            },
            data: JSON.stringify(filters),
            onerror: function () {
                notifySnackBarError("Detailed Teams");
            },
            onload: function (response) {
                let jsonResponse = JSON.parse(response.responseText);
                txt+=jsonResponse.data
                txt+=`<div id="excludedDivs" style="padding-top:15px; text-align:center; margin:0 auto;">
                <button class="stx-btn-nt" id="btn-show">Show</button>
                <button class="stx-btn-nt" id="btn-exclude">Exclude</button>
                <button class="stx-btn-nt" id="btn-reset">Reset</button></div>
                `

                document.getElementById("nt_loader")?.remove()
                document.getElementById("stxFilterBar")
                    ?.insertAdjacentHTML("afterend", txt);


                document.getElementById('btn-exclude').addEventListener('click', (e) => {
                    let excluded = new Map(JSON.parse(GM_getValue("excluded-"+window.sport+"-"+document.getElementById("type").value, "[]")));
                    e.preventDefault();
                    e.stopPropagation();
                    document.querySelectorAll('#searchDiv input[type="checkbox"]:checked').forEach(cb => {
                        excluded.set(cb.value,{
                            id: cb.value,
                            player_name: cb.dataset.nombre,
                            team:cb.dataset.equipo
                        });
                        const tr = cb.closest('tr');
                        if (tr) {
                            tr.remove();
                        }
                    });
                    GM_setValue("excluded-"+window.sport+"-"+document.getElementById("type").value, JSON.stringify([...excluded]));
                });

                document.getElementById('btn-reset').addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!confirm("Are you sure?")) {
                        return;
                    }
                    GM_setValue("excluded-" + window.sport + "-" + document.getElementById("type").value, "[]");
                    excluded = new Map();
                });



                document.getElementById('btn-show').addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    let excluded = new Map(JSON.parse(GM_getValue("excluded-"+window.sport+"-"+document.getElementById("type").value, "[]")));

                    let rows = '';
                    let i = 1;
                    excluded.forEach(item => {
                        rows += `<tr>
        <td>${i++}</td>
        <td>${item.id}</td>
        <td>${item.player_name}</td>
        <td>${item.team}</td>
        <td><button class="mz-excl-del" data-id="${item.id}">🗑</button></td>
    </tr>`;
                    });

                    const modal = document.createElement('div');
                    modal.id = 'mz-reset-modal';
                    modal.innerHTML = `
    <div class="mz-modal-overlay">
      <div class="mz-modal-box">
        <div class="mz-modal-header">
          <span>Excluded players</span>
          <button class="mz-modal-close">✕</button>
        </div>
        <div class="mz-modal-body">
          <table class="ntSearch">
            <thead>
              <tr>
                <th>#</th>
                <th>Player ID</th>
                <th>Name</th>
                <th>Team</th>
                <th></th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;

                    modal.querySelector('.mz-modal-close').addEventListener('click', () => modal.remove());
                    modal.querySelector('.mz-modal-overlay').addEventListener('click', (e) => {
                        if (e.target === e.currentTarget) modal.remove();
                    });
                    document.body.appendChild(modal);
                    modal.querySelectorAll('.mz-excl-del').forEach(btn => {
                        btn.addEventListener('click', () => {
                            excluded.delete(btn.dataset.id);
                            btn.closest('tr').remove();
                            GM_setValue("excluded-"+window.sport+"-"+document.getElementById("type").value, JSON.stringify([...excluded]));
                        });
                    });
                });








                document.querySelectorAll('[id*="ver_"]').forEach(el => {
                    el.addEventListener("click", (e) => {
                        const id = el.id;
                        const numero = id.split("ver_")[1];
                        let link = "https://www.managerzone.com/?p=national_teams&sub=search&pid="+numero
                        openPopup(ntid,numero)
                    });
                });











            }

        });



    }
    function injectPopup() {
        if (document.getElementById('mz-player-popup')) return;

        const overlay = document.createElement('div');
        overlay.id = 'mz-popup-overlay';
        overlay.addEventListener('click', closePopup);
        document.body.appendChild(overlay);

        const popup = document.createElement('div');
        popup.id = 'mz-player-popup';
        popup.innerHTML = `
    <div class="popup-close">
    <h3 id="h3_popup" style="position: relative; margin: 0 auto;">NT Player</h3>
      <button title="Cerrar">✕</button>
    </div>
    <div id="mz-popup-content">
      <div id="popup-loading" class="popup-loading">Loading player...</div>
    </div>
  `;
        popup.querySelector('.popup-close button').addEventListener('click', closePopup);
        document.body.appendChild(popup);
    }
    function openPopup(ntid,playerId) {
        injectPopup();
        document.getElementById('mz-popup-overlay').classList.add('open');
        document.getElementById('mz-player-popup').classList.add('open');
        document.getElementById("popup-loading").innerHTML="Loading player..."
        renderPopupContent(ntid,playerId);
    }
    function closePopup() {
        document.getElementById('mz-player-popup')?.classList.remove('open');
        document.getElementById('mz-popup-overlay')?.classList.remove('open');
    }
    async function renderPopupContent(ntid,playerId) {
        let data=await getNTPlayerData(ntid,playerId,"all")
        const content = document.getElementById('mz-popup-content');
        content.innerHTML = `
    <div class="popup-header" style="display:none;">
    </div>

    <div class="popup-section" style="margin-top: 18em;">
      <div id="popup-loading" class="popup-loading">${data.outerHTML}</div>
    </div>
  `;


        let skill_vals= document.querySelectorAll(".skillval");
        skill_vals.forEach(skill => {
            let skillValue = skill.querySelectorAll("span")
            let valor = parseInt(skillValue[0].innerHTML, 10);
            let dataToInsert = '<div class="skill" style="white-space: nowrap; font-size:0;padding: 0 0 0 4px;">'
            for (let i = 0; i < valor; i++) {
                if (skillValue[0].classList.contains('maxed')) {
                    dataToInsert += maxed_imgs.get('maxed_'+window.sport)
                } else {
                    dataToInsert += maxed_imgs.get('unmaxed_'+window.sport)
                }
            }
            let balls_td = skill.previousElementSibling;
            balls_td.querySelector("#container").innerHTML=dataToInsert
        });


    }
    function stxUpdateRange() {
        document.getElementById('stxAgeMin').style.pointerEvents
        document.getElementById('stxAgeMax').style.pointerEvents
        const min = parseInt(document.getElementById('stxAgeMin').value);
        const max = parseInt(document.getElementById('stxAgeMax').value);

        if (min > max) {
            document.getElementById('stxAgeMin').value = max;
            document.getElementById('stxAgeMax').value = min;
        }

        const lo = Math.min(min, max);
        const hi = Math.max(min, max);

        document.getElementById('stxAgeMinVal').textContent = lo;
        document.getElementById('stxAgeMaxVal').textContent = hi;

        const pct = (v) => ((v - 16) / (40 - 16)) * 100;
        const track = document.getElementById('stxTrack');
        track.style.left  = pct(lo) + '%';
        track.style.width = (pct(hi) - pct(lo)) + '%';
    }
    function deleteCols(tabla, numColumnas) {
        let filas = tabla.rows;

        for (let i = 0; i < filas.length; i++) {
            // Recorremos las celdas desde la última hasta la columna X+1
            while (filas[i].cells.length > numColumnas) {
                filas[i].deleteCell(numColumnas); // Elimina la columna después de las primeras X
            }
        }
    }
    function waitToDOMArgs(function_to_execute, classToSearch, elementIndex, miliseconds, ...args) {
        let interval = setInterval(function () {
            let elements = document.querySelectorAll(classToSearch);
            if (elements.length > 0 && elements[elementIndex]) {
                clearInterval(interval);
                clearTimeout(timeout);
                function_to_execute(...args);
            }
        }, 100);


        let timeout = setTimeout(function () {
            clearInterval(interval);
        }, miliseconds);
    }
    function waitToDOM(function_to_execute, classToSearch, elementIndex, miliseconds) {
        let interval = setInterval(function () {
            let elements = document.querySelectorAll(classToSearch);
            if (elements.length > 0 && elements[elementIndex]) {
                clearInterval(interval);
                clearTimeout(timeout);
                function_to_execute();
            }
        }, 100);


        let timeout = setTimeout(function () {
            clearInterval(interval);
        }, miliseconds);
    }
    function waitToDOMById(function_to_execute, idToSearch, miliseconds) {
        let interval = setInterval(function () {
            let element = document.getElementById(idToSearch);
            if (element) {
                clearInterval(interval);
                clearTimeout(timeout);
                function_to_execute();
            }
        }, 100);


        let timeout = setTimeout(function () {
            clearInterval(interval);
        }, miliseconds);
    }
    function waitForElement(selector, timeout = 10000) {
        return new Promise((resolve, reject) => {
            const existing = document.querySelector(selector);
            if (existing) return resolve(existing);

            const timer = setTimeout(() => {
                observerElement.disconnect();
                reject(new Error(`Timeout: "${selector}" no apareció en ${timeout}ms`));
            }, timeout);

            let observerElement = new MutationObserver((_, obs) => {
                const el = document.querySelector(selector);
                if (el) {
                    clearTimeout(timer);
                    obs.disconnect();
                    resolve(el);
                }
            });

            observerElement.observe(document.body, { childList: true, subtree: true });
        });
    }
    function openWindow(link, porAncho, porAlto) {
        let ventanaAncho = (window.innerWidth) * porAncho
        let ventanaAlto = (window.innerHeight) * porAlto
        let ventanaIzquierda = (window.innerWidth - ventanaAncho) / 2;
        let ventanaArriba = (window.innerHeight - ventanaAlto) / 2;
        let opcionesVentana = "width=" + ventanaAncho +
            ",height=" + ventanaAlto +
            ",left=" + ventanaIzquierda +
            ",top=" + ventanaArriba;

        if ((GM_getValue("tabsConfig") === false) && (GM_getValue("windowsConfig") === true)) {
            window.open(link, "_blank", opcionesVentana);
        }
        if ((GM_getValue("tabsConfig") === true) && (GM_getValue("windowsConfig") === false)) {
            window.open(link, "_blank");
        }
    }
    function ordenarTabla(col, byClassName, param, putSortIconFlag) {
        let table
        if (byClassName) {
            let elems = document.getElementsByClassName(param);
            table = elems[0]
        } else {
            table = document.getElementById(param)
        }
        if (putSortIconFlag) { putSortIcon(col, table) }
        let rows = Array.from(table.tBodies[0].rows);
        let isAsc = document.getElementById("ord_table").value === "ascendente";

        let parseNumberToOrder = (str) => {
            let s = str.trim().replace(/\s+/g, '');
            s = s.replace(/,/g, '');
            let num = parseFloat(s);
            return isNaN(num) ? 0 : num;
        };

        let lang = window.userLocal.slice(0, 2);
        rows.sort(function (a, b) {
            let aNum, bNum;
            if ((lang === "fr") || (lang === "ru")) {
                aNum = parseNumberToOrder(a.cells[col].textContent);
                bNum = parseNumberToOrder(b.cells[col].textContent);

            } else {

                aNum = parseFloat(a.cells[col].textContent.trim().replace(/\./g, '').replace(/\,/g, '')) || 0;
                bNum = parseFloat(b.cells[col].textContent.trim().replace(/\./g, '').replace(/\,/g, '')) || 0;

            }
            return isAsc ? aNum - bNum : bNum - aNum;
        });

        rows.forEach(function (row) {
            table.tBodies[0].appendChild(row);
        });

        if (isAsc) {
            document.getElementById("ord_table").value = "descendente";
        } else {
            document.getElementById("ord_table").value = "ascendente";
        }

        let filas = table.getElementsByTagName("tr");
        for (let i = 1; i < filas.length; i++) {
            let primeraCelda = filas[i].getElementsByTagName("td")[0];
            primeraCelda.textContent = i;
        }


    }
    async function getSelects() {
        const actual_date = getActualDate()
        if (actual_date !== GM_getValue("date_checked_selects")) {
            GM_setValue("date_checked_selects", actual_date)
            await fetchSelects()
        }
    }
    function ordenarTablaText(col, byClassName, param, putSortIconFlag) {
        let table = document.getElementById(param)
        let rows = Array.from(table.tBodies[0].rows);
        let isAsc = document.getElementById("ord_table").value === "ascendente";
        if (putSortIconFlag) { putSortIcon(col, table) }
        rows.sort(function (a, b) {
            let aText = a.cells[col].textContent.toLowerCase().trim();
            let bText = b.cells[col].textContent.toLowerCase().trim();
            if (aText < bText) {
                return isAsc ? -1 : 1;
            }
            if (aText > bText) {
                return isAsc ? 1 : -1;
            }
            return 0;
        });

        rows.forEach(function (row) {
            table.tBodies[0].appendChild(row);
        });

        if (isAsc) {
            document.getElementById("ord_table").value = "descendente";
        } else {
            document.getElementById("ord_table").value = "ascendente";
        }


        let filas = table.getElementsByTagName("tr");
        for (let i = 1; i < filas.length; i++) {
            let primeraCelda = filas[i].getElementsByTagName("td")[0];
            primeraCelda.textContent = i;
        }

    }
    function checkClassNameExists(element, className) {
        if (className === "") {
            return true;
        } else {
            return element.classList.contains(className);
        }
    }
    function getCookie(nombre) {
        let regex = new RegExp("(?:(?:^|.*;\\s*)" + nombre + "\\s*\\=\\s*([^;]*).*$)|^.*$");
        let valorCookie = document.cookie.replace(regex, "$1");
        return decodeURIComponent(valorCookie);
    }
    function generateValuesSelect(cat) {


        let defaults = new Map();
        defaults.set('senior', 'valor');
        defaults.set('u23', 'valor23');
        defaults.set('u21', 'valor21');
        defaults.set('u18', 'valor18');

        let values = new Map();
        values.set('valor', 'Value');
        values.set('valor23', 'U23 Value');
        values.set('valor21', 'U21 Value');
        values.set('valor18', 'U18 Value');
        values.set('salario', 'Salary');
        values.set('valorUPSenior', 'LM Value');
        values.set('valorUPSUB23', 'U23 LM Value');
        values.set('valorUPSUB21', 'U21 LM Value');
        values.set('valorUPSUB18', 'U18 LM Value');
        values.set('edad', 'Age');
        values.set('valor11', 'TOP 11/21');
        values.set('valor11_23', 'U23 TOP 11/21');
        values.set('valor11_21', 'U21 TOP 11/21');
        values.set('valor11_18', 'U18 TOP 11/21');
        values.set('noNac', 'Foreigners');
        values.set('elo', 'ELO Score');
        values.set('elo23', 'U23 ELO Score');
        values.set('elo21', 'U21 ELO Score');
        values.set('elo18', 'U18 ELO Score');
        values.set('numJugadores', 'Number of players');


        let default_value = GM_getValue("league_default_" + cat, defaults.get(cat))
        GM_setValue("league_default_" + cat, default_value)

        let select = "<select class='stx-select' id='league_default_select_" + cat + "' style='width:10em;'>";
        values.forEach((valor, clave) => {
            let checked = ""
            if (clave === default_value) {
                checked = "selected"
            }
            select += "<option " + checked + " value='" + clave + "'>" + valor + "</option>";
        });
        select += "</select>"
        return select;

    }
    function createLeagueConfigOptionsListeners() {

        let defaults = new Map();
        defaults.set('senior', 'valor');
        defaults.set('u23', 'valor23');
        defaults.set('u21', 'valor21');
        defaults.set('u18', 'valor18');

        defaults.forEach((valor, clave) => {
            document.getElementById("league_default_select_" + clave).addEventListener('change', function () {

                let selectElement = document.getElementById("league_default_select_" + clave);
                GM_setValue("league_default_" + clave, selectElement.value)
            });

        });
        document.getElementById("league_graph_check").addEventListener('click', function () {
            if (document.getElementById("league_graph_check").checked) {
                GM_setValue("league_graph_button", "checked")
            } else {
                GM_setValue("league_graph_button", "")
            }
        });
        document.getElementById("league_report_check").addEventListener('click', function () {
            if (document.getElementById("league_report_check").checked) {
                GM_setValue("league_report_button", "checked")
            } else {
                GM_setValue("league_report_button", "")
            }
        });

        document.getElementById("league_calendar_check").addEventListener('click', function () {
            if (document.getElementById("league_calendar_check").checked) {
                GM_setValue("league_calendar_button", "checked")
            } else {
                GM_setValue("league_calendar_button", "")
            }

        });

    }
    function createModalMenu() {
        if (
            GM_getValue("bg_native") === null ||
            GM_getValue("bg_native") === undefined
        ) {
            GM_setValue("bg_native", "rgb(228, 200, 0)")
            GM_setValue("color_native", "rgb(255, 255, 255)")
        }

        let lightedColor = lightenColor(GM_getValue("bg_native"), 50);
        let lightedColor1 = lightenColor(GM_getValue("bg_native"), 40);
        let darkedColor = darkenColor(GM_getValue("bg_native"), 25);

        let bgNative = GM_getValue("bg_native").replace("#", "%23");

        const style = document.createElement('style');
        style.textContent = `
        #stx-overlay {
            display: none; position: fixed; inset: 0; z-index: 99998;
            background: rgba(0,0,0,0.45);
            align-items: center; justify-content: center;
        }
        #stx-overlay.open { display: flex; }
        .stx-modal {
            background: #fff; border-radius: 12px; overflow: hidden;
            width: 90%; max-width: 150vh; max-height: 100vh;
            overflow-y: auto; font-family: system-ui, sans-serif;
        }
        .stx-header {
            background: ${GM_getValue("bg_native")}; padding: 5px 16px;
            display: flex; align-items: center; justify-content: space-between;
            position: sticky; top: 0; z-index: 1;
        }
        .stx-header span { font-size: 15px; font-weight: 600; color: ${GM_getValue("color_native")}; }
        .stx-close {
            width: 28px; height: 28px; border-radius: 50%;
            background: #fff; border: none; cursor: pointer;
            font-size: 14px; color: #555; display: flex;
            align-items: center; justify-content: center;
        }
        .stx-section { padding: 7px 11px; border-bottom: 1px solid #e5e5e5; }
        .stx-section-title {
            font-size: 10px; font-weight: 600; color: #999;
            text-transform: uppercase; letter-spacing: .06em; margin-bottom: 3px;
        }
        .stx-toggles {
            display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 5px;
        }
        .stx-toggle {
            display: flex; align-items: center; gap: 7px;
            font-size: 12px; color: #1a1a1a; cursor: pointer;
            padding: 2px 3px; border-radius: 7px;
            background: #f5f5f5; border: 0.5px solid #e0e0e0;
            user-select: none; transition: background .12s;
        }
        .stx-toggle:hover { background: #ebebeb; }
        .stx-dot {
            width: 14px; height: 14px; border-radius: 3px;
            border: 1.5px solid #ccc; background: #fff; flex-shrink: 0;
            display: flex; align-items: center; justify-content: center;
            transition: background .12s, border-color .12s;
        }
        .stx-toggle.on .stx-dot { background:${GM_getValue("bg_native")}; border-color: #c9a400; }
        .stx-toggle.on .stx-dot::after {
            content: ''; display: block;
            width: 6px; height: 6px; border-radius: 1px; background: #3a2e00;
        }
        .stx-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 8px; }

        .stx-row-select {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 8px;
}

.stx-group-select {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 180px;
}


        .stx-row label { font-size: 12px; color: #888; }
        .stx-checkrow { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; }
        .stx-checkitem { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #1a1a1a; cursor: pointer; }
        .stx-checkitem input { accent-color: ${GM_getValue("bg_native")}; width: 14px; height: 14px; cursor: pointer; }
        .stx-slider-row { display: flex; align-items: center; gap: 10px; margin-top: 6px; }
        .stx-slider-row label { font-size: 12px; color: #888; white-space: nowrap; }
        .stx-slider-row input[type=range] { flex: 1; accent-color:${GM_getValue("bg_native")}; }
        .stx-slider-val { font-size: 12px; color: #555; min-width: 28px; }
        .stx-two-col { display: flex; gap: 20px; flex-wrap: wrap; }
        .stx-paypal { text-align: center; padding: 10px 0 4px; }
        .stx-paypal p { font-size: 12px; color: #888; margin-bottom: 6px; }
        .stx-footer { padding: 12px 16px; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
        .stx-btn {
            padding: 7px 16px; border-radius: 7px; border: none;
            font-size: 13px; font-weight: 500; cursor: pointer;
        }
        .stx-btn-blue   { background: #2196f3; color: #fff; }
        .stx-btn-green  { background: #4caf50; color: #fff; }
        .stx-btn-orange { background: #ff9800; color: #fff; }
        .stx-btn-red    { background: #f44336; color: #fff; }
        .stx-update-banner {
            background: ${lightedColor}; border-left: 3px solid ${lightedColor};
            padding: 8px 16px; font-size: 13px; color: ${GM_getValue("bg_color")};
        }


        .stx-select {
    font-size: 12px;
    padding: 5px 8px;
    border-radius: 7px;
    border: 0.5px solid ${GM_getValue("bg_native")};
    background: ${lightedColor1};
    color: ${GM_getValue("color_native")};
    font-weight: 500;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='${bgNative}'/%3E%3C/svg%3E");    background-repeat: no-repeat;
    background-position: right 8px center;
    padding-right: 24px;
    transition: border-color .12s, background .12s;
}
.stx-select:hover {
    border-color: ${GM_getValue("bg_native")};
    background-color:${darkedColor};
}
.stx-select:focus {
    outline: none;
    border-color: ${GM_getValue("bg_native")};
    box-shadow: 0 0 0 2px rgba(245,200,0,0.25);
}
    `;
        document.head.appendChild(style);
        const defaults = { daysNames:true,
            playerPrice:true,leagueFlag: true, matchFlag: true, matchForfeit: true, matchForm: true, federationFlag: true,
            playersFlag: true, countryRankFlag: true, eloNextMatchesFlag: true,
            eloPlayedMatchesFlag: true, teamPageFlag: true, trainingReportFlag: true,
            eloHiddenPlayedMatchesFlag: true, flFlag: true, cupFlag: true,
            nationalTeamFlag: true, tacticsResultsFlag: true,
            transfersFilterFlag: true, transfersSellerFlag: true,
            league_graph_button: "checked", league_report_button: "checked",
            league_calendar_button: "checked", windowsConfig: true,
            tabsConfig: false, show_league_selects: true,
            show_tactic_filter: true, league_image_size: 20, transfer_grid_2: false, transfer_grid_4: true,
            transfersTaxFlag: true, showSkillsResume: false, tacticsSkillsResume: true, teamsFinancialMarket: true,
            onlySinglePages: false, eloChangeCalendar: true, trainingPercentages: true, partialSkills: true, onlySinglePagesSkills: true,
            positionsColors: true, positionsColorsBG: false, collapseLeagueButtons: false, transfersPlayerCompare: true, floatingDropdown: true,
            telegramNotifications: true,gameNotifications:true,playerSaleLeague:true,monitorTeams:true,forfeitMatches:false,trainingProgresPlayersPage:false,
            trainingProgresTransfersPage:false
        };
        Object.entries(defaults).forEach(([k, v]) => {
            if (GM_getValue(k) === undefined) GM_setValue(k, v);
        });

        const legendDiv = document.createElement('div');
        legendDiv.id = 'legendDiv';
        legendDiv.className = 'stx_legend';

        let iconHtml = '<div style="writing-mode: tb-rl; -webkit-writing-mode: vertical-rl; margin: 0 auto; text-align:center;">';
        if (GM_getValue("available_new_version") === "yes") {
            iconHtml += '<img alt="" id="alert_stx_image" src="https://statsxente.com/MZ1/View/Images/alert.png" style="width:15px;height:15px;"/>';
        }
        iconHtml += '<img alt="" src="https://statsxente.com/MZ1/View/Images/main_icon.png" style="width:25px;height:25px;"/>';
        iconHtml += '</div>';

        legendDiv.innerHTML = iconHtml;
        document.body.appendChild(legendDiv);


        const snackbar = document.createElement('div');
        snackbar.id = 'snackbar_stx';
        snackbar.style.cssText = 'position:fixed;bottom:60px;right:12px;z-index:99999;';
        document.body.appendChild(snackbar);


        const overlay = document.createElement('div');
        overlay.id = 'stx-overlay';
        const chk = key => GM_getValue(key) ? 'checked' : '';
        const tog = key => GM_getValue(key) ? 'on' : '';

        const modules = [
            // Core competition structure
            { key: 'leagueFlag', id: 'leagueSelect', label: 'League' },
            { key: 'federationFlag', id: 'federationSelect', label: 'Federation' },
            { key: 'cupFlag', id: 'cupFlagSelect', label: 'Cups' },
            { key: 'flFlag', id: 'flFlagSelect', label: 'Friendly leagues' },

            // Teams & players
            { key: 'teamPageFlag', id: 'teamSelect', label: 'Team' },
            { key: 'playersFlag', id: 'playersSelect', label: 'Players' },
            { key: 'partialSkills', id: 'partialSkills', label: 'Partial Skills' },
            { key: 'nationalTeamFlag', id: 'nationalTeamFlagSelect', label: 'National team' },
            { key: 'countryRankFlag', id: 'countryRankSelect', label: 'Country rank' },

            // Matches
            { key: 'matchFlag', id: 'matchSelect', label: 'Match' },
            { key: 'matchForfeit', id: 'matchForfeit', label: 'Match Forfeit' },
            { key: 'matchForm', id: 'matchForm', label: 'Match Form' },

            // ELO related
            { key: 'eloPlayedMatchesFlag', id: 'eloPlayedSelect', label: 'ELO changes' },
            { key: 'eloHiddenPlayedMatchesFlag', id: 'eloHiddenPlayedMatchesSelect', label: 'ELO hidden matches' },
            { key: 'eloNextMatchesFlag', id: 'eloScheduledSelect', label: 'ELO team scores' },
            { key: 'eloChangeCalendar', id: 'eloChangeCalendar', label: 'ELO changes calendar' },

            // Training
            { key: 'trainingReportFlag', id: 'trainingReportSelect', label: 'Training report' },
            { key: 'trainingPercentages', id: 'trainingPercentages', label: 'Training Percentages' },


            // Tactics
            { key: 'tacticsResultsFlag', id: 'tacticsResultsFlagSelect', label: 'Tactics results' },
            { key: 'tacticsSkillsResume', id: 'tacticsSkillsResume', label: 'Tactics skills resume' },

            // Transfers
            { key: 'transfersFilterFlag', id: 'transfersFilterFlagSelect', label: 'Transfers filter' },
            { key: 'transfersSellerFlag', id: 'transfersSellerSelect', label: 'Transfers seller' },
            { key: 'transfersTaxFlag', id: 'transfersTaxSelect', label: 'Transfers tax' },
            { key: 'transfersPlayerCompare', id: 'transfersPlayerCompare', label: 'TM player compare' },

            // Finance
            { key: 'teamsFinancialMarket', id: 'teamsFinancialMarket', label: 'Teams financial data' },
            { key: 'positionsColors', id: 'positionsColors', label: 'Positions colors' },

            { key: 'telegramNotifications', id: 'telegramNotifications', label: 'Telegram Notifications' },
            { key: 'gameNotifications', id: 'gameNotifications', label: 'Game Notifications' },

            { key: 'playerSaleLeague', id: 'playerSaleLeague', label: 'Players on sale' },
            { key: 'monitorTeams', id: 'monitorTeams', label: 'Monitor Teams' },
            { key: 'playerPrice', id: 'playerPrice', label: 'Player Price Analyzer' },

            { key: 'daysNames', id: 'daysNames', label: 'Weekday Names' },

            { key: 'forfeitMatches', id: 'forfeitMatches', label: 'Forfeit Matches' },

            { key: 'trainingProgresPlayersPage', id: 'trainingProgresPlayersPage', label: 'Training Progress [Players]' },
            { key: 'trainingProgresTransfersPage', id: 'trainingProgresTransfersPage', label: 'Training Progress [Transfers]' },





        ];

        let html = '<div class="stx-modal">';


        html += `<div class="stx-header"><span>Stast Xente Script Config (${GM_info.script.version})</span><button class="stx-close" id="stxClose">✕</button></div>`;

        // Update banner
        if (GM_getValue("available_new_version") === "yes") {
            html += `<div class="stx-update-banner">New version available: <strong>${GM_getValue("stx_latest_version")}</strong> — <button class="stx-btn stx-btn-blue" id="updateButton" style="padding:3px 10px;font-size:12px;"><i class="bi bi-arrow-down-circle-fill" style="font-style:normal;"> Update</i></button></div>`;
        }

        // Modules toggles
        html += '<div class="stx-section"><div class="stx-section-title">Modules</div><div class="stx-toggles">';
        modules.forEach(m => {
            html += `<label class="stx-toggle ${tog(m.key)}" data-key="${m.key}" id="${m.id}"><div class="stx-dot"></div>${m.label}</label>`;
        });
        html += '</div></div>';
        html += '<div class="stx-section"><div class="stx-section-title">Leagues config</div>';
        html += '<div class="stx-row-select">';
        ['senior', 'u23', 'u21', 'u18'].forEach(cat => {
            html += `
        <div class="stx-group-select">
            <label style="min-width:4em;">${cat.toUpperCase()}</label>
            ${generateValuesSelect(cat)}
        </div>
    `;
        });
        html += '</div>';



        html += '<div class="stx-checkrow" style="margin-bottom:8px;">';
        html += `<label class="stx-checkitem"><input type="checkbox" id="league_graph_check" ${chk('league_graph_button')}> Progress</label>`;
        html += `<label class="stx-checkitem"><input type="checkbox" id="league_report_check" ${chk('league_report_button')}> Graph</label>`;
        html += `<label class="stx-checkitem"><input type="checkbox" id="league_calendar_check" ${chk('league_calendar_button')}> ELO matches</label>`;
        html += `<label class="stx-checkitem"><input type="checkbox" id="show_league_checkbox" ${chk('show_league_selects')}> Show selects</label>`;
        html += `<label class="stx-checkitem"><input type="checkbox" id="collapseLeagueButtons" ${chk('collapseLeagueButtons')}> Collapse buttons</label>`;

        html += '</div>';
        html += `<div class="stx-slider-row"><label>Icons size</label><input type="range" min="10" max="30" step="1" value="${GM_getValue('league_image_size')}" id="slider_input"><span class="stx-slider-val" id="sizeImageLeagueSpan">${GM_getValue('league_image_size')}</span></div>`;
        html += '</div>';

        // Played matches + Tabs
        html += '<div class="stx-section stx-two-col">';
        html += '<div><div class="stx-section-title">Played matches</div>';
        html += `<label class="stx-checkitem"><input type="checkbox" id="show_tactic_checkbox" ${chk('show_tactic_filter')}> Show tactic filter</label></div>`;
        html += '<div><div class="stx-section-title">Tabs config</div><div class="stx-checkrow">';
        html += `<label class="stx-checkitem"><input type="checkbox" id="windowsConfig" ${chk('windowsConfig')}> Windows</label>`;
        html += `<label class="stx-checkitem"><input type="checkbox" id="tabsConfig" ${chk('tabsConfig')}> Tabs</label>`;
        html += '</div></div>'

        //Transfer tax grid
        html += '<div><div class="stx-section-title">Transfer Tax Grid</div><div class="stx-checkrow">';
        html += `<label class="stx-checkitem"><input type="checkbox" id="transfer_grid_2" ${chk('transfer_grid_2')}> 2x2 Grid</label>`;
        html += `<label class="stx-checkitem"><input type="checkbox" id="transfer_grid_4" ${chk('transfer_grid_4')}> 1x4 Grid</label>`;
        html += '</div></div>'

        //Tactic skills resume
        html += '<div><div class="stx-section-title">Tactics Page</div><div class="stx-checkrow">';
        html += `<label class="stx-checkitem"><input type="checkbox" id="showSkillsResume" ${chk('showSkillsResume')}> Show skills resume</label>`;
        html += '</div></div>'

        //Teams financial market
        html += '<div><div class="stx-section-title">Teams financial data</div><div class="stx-checkrow">';
        html += `<label class="stx-checkitem"><input type="checkbox" id="onlySinglePages" ${chk('onlySinglePages')}> Only on single pages</label>`;
        html += '</div></div>'

        html += '<div><div class="stx-section-title">Partial Skills</div><div class="stx-checkrow">';
        html += `<label class="stx-checkitem"><input type="checkbox" id="onlySinglePagesSkills" ${chk('onlySinglePagesSkills')}> Only on single pages</label>`;
        html += '</div></div>'

        html += '<div><div class="stx-section-title">Positions Color</div><div class="stx-checkrow">';
        html += `<label class="stx-checkitem"><input type="checkbox" id="positionsColorsBG" ${chk('positionsColorsBG')}> Background</label>`;
        html += `<div class="stx-group-select" style="flex:0;">
    <select class="stx-select" id="bg_transp">
        <option value="0.10" ${bg_transp === "0.10" ? "selected" : ""}>10%</option>
        <option value="0.25" ${bg_transp === "0.25" ? "selected" : ""}>25%</option>
        <option value="0.50" ${bg_transp === "0.50" ? "selected" : ""}>50%</option>
        <option value="0.75" ${bg_transp === "0.75" ? "selected" : ""}>75%</option>
        <option value="0.80" ${bg_transp === "0.80" ? "selected" : ""}>80%</option>
    </select>
</div>`;
        if (window.sport === "soccer") {
            html += `<label>
            <input type="color" class="pos-color" data-pos="Goalkeeper"
           value="${playerPosColors.get('Goalkeeper').slice(0, 7)}"/>
             Goalkeeper
           </label>`;

            html += `<label>
           <input type="color" class="pos-color" data-pos="Defender"
           value="${playerPosColors.get('Defender').slice(0, 7)}"/>
            Defender
             </label>`;

            html += `<label>
                  <input type="color" class="pos-color" data-pos="Midfielder"
           value="${playerPosColors.get('Midfielder').slice(0, 7)}"/>
             Midfielder
           </label>`;

            html += `<label>
            <input type="color" class="pos-color" data-pos="Striker"
            value="${playerPosColors.get('Striker').slice(0, 7)}"/>
            Striker
             </label>`;

            html += `<label>
            <input type="color" class="pos-color" data-pos="Wing"
            value="${playerPosColors.get('Wing').slice(0, 7)}"/>
            Wing
             </label>`;
        } else {


            html += `<label>
            <input type="color" class="pos-color" data-pos="Goalkeeper_hockey"
           value="${playerPosColors.get('Goalkeeper_hockey').slice(0, 7)}"/>
             Goalkeeper
           </label>`;

            html += `<label>
           <input type="color" class="pos-color" data-pos="Defender_hockey"
           value="${playerPosColors.get('Defender_hockey').slice(0, 7)}"/>
            Defender
             </label>`;

            html += `<label>
                  <input type="color" class="pos-color" data-pos="Center"
           value="${playerPosColors.get('Center').slice(0, 7)}"/>
             Center
           </label>`;
            html += `<label>
            <input type="color" class="pos-color" data-pos="Wing_hockey"
            value="${playerPosColors.get('Wing_hockey').slice(0, 7)}"/>
            Wing
             </label>`;
        }
        html += '</div></div>';




        html += '<div><div class="stx-section-title">TM Player Compare</div><div class="stx-checkrow">';
        html += `<label class="stx-checkitem"><input type="checkbox" id="floatingDropdown" ${chk('floatingDropdown')}> Floating dropdown</label>`;
        html += '</div></div>'


        html += '<div><div class="stx-section-title">Telegram Chat ID</div><div class="stx-checkrow">';
        html += `<input style="border-radius:3px; width:7em; background-color: ${lightedColor1};" type="text" value="${telegramChatId}" id="telegramChatId" placeholder="Your chat id">`;
        if (telegramChatId !== "") {
            html +=`<a target="_blank" href="https://statsxente.com/MZ1/View/telegramTransfersBot.php?sport=${window.sport}&notify_to=${telegramChatId}&username=${GM_getValue("stx_u")}">`
            html +='<img src="https://statsxente.com/MZ1/View/Images/telegram.png" width="25" height="25" style="cursor:pointer;"/></a>'
        }
        html += '</div></div>'




        html += '</div>';



        // PayPal
        html += '<div class="stx-paypal"><p>Support the project</p>';
        html += '<div style="display: flex; align-items: center;gap: 10px;justify-content: center;">'
        html += '<a href="https://www.paypal.com/donate?hosted_button_id=C6JN5W2LHP3Z8" target="_blank"><img alt="" src="https://statsxente.com/MZ1/View/Images/paypal_script.png" width="50" height="50"/></a>';
        html += '<a href="https://buymeacoffee.com/statsxente" target="_blank"><img alt="" src="https://statsxente.com/MZ1/View/Images/buy_me_a_coffee.svg" width="60" height="60"/></a>'
        html += '</div>';
        html += '</div>';

        // Footer buttons
        html += '<div class="stx-footer">';
        html += '<button class="stx-btn stx-btn-green" id="saveButton"><i class="bi bi-house-door-fill" style="font-style:normal;"> Save</i></button>';
        html += '<a href="https://www.managerzone.com/?p=forum&sub=topic&topic_id=13032964&forum_id=10&sport=soccer" target="_blank"><button class="stx-btn stx-btn-blue"><i class="bi bi-eye-fill" style="font-style:normal;"> Details</i></button></a>';
        html += '<button class="stx-btn stx-btn-orange" id="reloadSelects"><i class="bi bi-arrow-clockwise" style="font-style:normal;"> Reload Selects</i></button>';
        html += '<button class="stx-btn stx-btn-orange" id="resetDB"><i class="bi bi-database-fill" style="font-style:normal;"> Reset Database</i></button>';
        html += '<button class="stx-btn stx-btn-red" id="deleteButton"><i class="bi bi-trash-fill" style="font-style:normal;"> Reset</i></button>';
        html += '</div></div>';

        overlay.innerHTML = html;
        document.body.appendChild(overlay);

        //Colors:

        document.querySelectorAll('.pos-color').forEach(input => {

            input.addEventListener('change', function () {

                const pos = this.dataset.pos;
                const oldColor = playerPosColors.get(pos);
                const alpha = oldColor.length === 9 ? oldColor.slice(7, 9) : "ff";
                const newColor = this.value + alpha;
                playerPosColors.set(pos, newColor);
                GM_setValue(
                    "playerPosColors",
                    JSON.stringify([...playerPosColors])
                );
            });
        });


        document.getElementById("bg_transp").addEventListener("change", function () {
            GM_setValue("bg_transp", this.value)
        });


        // Toggle modules
        overlay.querySelectorAll('.stx-toggle').forEach(label => {
            label.addEventListener('click', () => label.classList.toggle('on'));
        });

        // Slider
        document.getElementById('slider_input').addEventListener('input', function () {
            document.getElementById('sizeImageLeagueSpan').textContent = this.value;
            document.getElementById('testImage') && (document.getElementById('testImage').style.width = this.value + 'px');
        });

        //Grids
        let grid2 = document.getElementById("transfer_grid_2");
        let grid4 = document.getElementById("transfer_grid_4");
        grid2.addEventListener("change", () => {
            if (grid2.checked) {
                grid4.checked = false;
            }
        });

        grid4.addEventListener("change", () => {
            if (grid4.checked) {
                grid2.checked = false;
            }
        });




        // Open/close modal
        legendDiv.addEventListener('click', () => overlay.classList.toggle('open'));
        document.getElementById('stxClose').addEventListener('click', () => overlay.classList.remove('open'));
        overlay.addEventListener('click', e => { if (e.target === overlay) overlay.classList.remove('open'); });

        // Save
        document.getElementById('saveButton').addEventListener('click', () => {
            // Persist module toggles
            modules.forEach(m => {
                GM_setValue(m.key, document.getElementById(m.id)?.classList.contains('on') ?? false);
            });
            GM_setValue('league_graph_button', document.getElementById('league_graph_check').checked ? 'checked' : '');
            GM_setValue('league_report_button', document.getElementById('league_report_check').checked ? 'checked' : '');
            GM_setValue('league_calendar_button', document.getElementById('league_calendar_check').checked ? 'checked' : '');
            GM_setValue('show_league_selects', document.getElementById('show_league_checkbox').checked);
            GM_setValue('show_tactic_filter', document.getElementById('show_tactic_checkbox').checked);
            GM_setValue('windowsConfig', document.getElementById('windowsConfig').checked);
            GM_setValue('tabsConfig', document.getElementById('tabsConfig').checked);
            GM_setValue('transfer_grid_2', document.getElementById('transfer_grid_2').checked);
            GM_setValue('transfer_grid_4', document.getElementById('transfer_grid_4').checked);
            GM_setValue('onlySinglePages', document.getElementById('onlySinglePages').checked);
            GM_setValue('onlySinglePagesSkills', document.getElementById('onlySinglePagesSkills').checked);
            GM_setValue('positionsColorsBG', document.getElementById('positionsColorsBG').checked);
            GM_setValue('showSkillsResume', document.getElementById('showSkillsResume').checked);
            GM_setValue('collapseLeagueButtons', document.getElementById('collapseLeagueButtons').checked);
            GM_setValue('floatingDropdown', document.getElementById('floatingDropdown').checked);
            GM_setValue('league_image_size', parseInt(document.getElementById('slider_input').value));
            GM_setValue('telegramChatId', document.getElementById("telegramChatId").value);
            window.location.reload();
        });

        // Reset DB
        document.getElementById('resetDB').addEventListener('click', () => {
            let now = Date.now();
            GM_setValue("TMplayersData_" + sport, "[]");
            GM_setValue("TM_lastReset_players" + sport, now);

            GM_setValue("TMteamsData_" + sport, "[]");
            GM_setValue("TM_lastReset_teams" + sport, now);

            GM_setValue("TMplayersFinancesData_" + sport, "[]");
            GM_setValue("TM_lastReset_teams_financial" + sport, now);
            teamFinancesCache = new Map();
            window.location.reload();
        });

        // Reset
        document.getElementById('deleteButton').addEventListener('click', () => {
            GM_listValues().forEach(key => GM_deleteValue(key));
            window.location.reload();
        });

        // Reload selects
        document.getElementById('reloadSelects').addEventListener('click', () => {
            GM_setValue("date_checked_selects", "0");
            getSelects();
            window.location.reload();
        });

        // Update button
        if (GM_getValue("available_new_version") === "yes") {
            document.getElementById('updateButton')?.addEventListener('click', () => {
                GM_setValue("date_checked_version", "-");
                window.open("https://update.greasyfork.org/scripts/491442/Stats%20Xente%20Script.user.js", "_blank");
            });
        }

        createLeagueConfigOptionsListeners();
        getNativeTableStyles();
    }
    function getNativeTableStyles() {
        let elemento = document.querySelector('.subheader.clearfix');
        if (elemento) {
            let estilo = getComputedStyle(elemento);
            let bg = estilo.backgroundColor
            let color = "white"
            if (estilo.backgroundColor === "rgba(0, 0, 0, 0)") {
                bg = "#a9b0b4"
            }
            GM_setValue("bg_native", bg)
            GM_setValue("color_native", color)
        }


    }
    function evaluarExpresion(expresion, datos) {
        // Reemplazamos las claves en la expresión con sus valores reales
        Object.keys(datos).forEach(clave => {
            expresion = expresion.replace(new RegExp(`\\b${clave}\\b`, 'g'), datos[clave]);
        });

        // Evaluamos la expresión de manera segura usando Function
        return new Function(`return ${expresion};`)();
    }
    function getDeviceFormat() {
        if (!document.getElementById("deviceFormatStx")) {
            let script = document.createElement('script');
            script.textContent = `
        var newElemenDeviceSTX = document.createElement("input");
        newElemenDeviceSTX.id= "deviceFormatStx";
        newElemenDeviceSTX.type = "hidden";
        newElemenDeviceSTX.value=window.device;
        document.body.appendChild(newElemenDeviceSTX);

`;
            document.documentElement.appendChild(script);
            script.remove();

            window.stx_device = document.getElementById("deviceFormatStx").value
        }
    }
    function extractTeamData(as) {
        let main_a = ""
        Array.from(as).forEach(a => {
            if (a.href.includes('tid')) {
                main_a = a
            }
        })
        let href = main_a.getAttribute('href');
        let urlParams = new URLSearchParams(href.split('?')[1]);
        return [urlParams.get('tid'), main_a.textContent]

    }
    function createModalEventListeners() {
        document.getElementById('leagueSelect').addEventListener('click', function () {
            GM_setValue("leagueFlag", !GM_getValue("leagueFlag"))
        });


        document.getElementById('federationSelect').addEventListener('click', function () {
            GM_setValue("federationFlag", !GM_getValue("federationFlag"))
        });

        document.getElementById('matchSelect').addEventListener('click', function () {
            GM_setValue("matchFlag", !GM_getValue("matchFlag"))
        });

        document.getElementById('playersSelect').addEventListener('click', function () {
            GM_setValue("playersFlag", !GM_getValue("playersFlag"))
        });

        document.getElementById('countryRankSelect').addEventListener('click', function () {
            GM_setValue("countryRankFlag", !GM_getValue("countryRankFlag"))
        });

        document.getElementById('eloPlayedSelect').addEventListener('click', function () {

            GM_setValue("eloPlayedMatchesFlag", !GM_getValue("eloPlayedMatchesFlag"))
        });

        document.getElementById('eloScheduledSelect').addEventListener('click', function () {
            GM_setValue("eloNextMatchesFlag", !GM_getValue("eloNextMatchesFlag"))
        });

        document.getElementById('eloHiddenPlayedMatchesSelect').addEventListener('click', function () {
            GM_setValue("eloHiddenPlayedMatchesFlag", !GM_getValue("eloHiddenPlayedMatchesFlag"))
        });


        document.getElementById('teamSelect').addEventListener('click', function () {
            GM_setValue("teamPageFlag", !GM_getValue("teamPageFlag"))
        });

        document.getElementById('trainingReportSelect').addEventListener('click', function () {
            GM_setValue("trainingReportFlag", !GM_getValue("trainingReportFlag"))
        });

        document.getElementById('flFlagSelect').addEventListener('click', function () {
            GM_setValue("flFlag", !GM_getValue("flFlag"))
        });

        document.getElementById('cupFlagSelect').addEventListener('click', function () {
            GM_setValue("cupFlag", !GM_getValue("cupFlag"))
        });

        document.getElementById('nationalTeamFlagSelect').addEventListener('click', function () {
            GM_setValue("nationalTeamFlag", !GM_getValue("nationalTeamFlag"))
        });

        document.getElementById('tacticsResultsFlagSelect').addEventListener('click', function () {
            GM_setValue("tacticsResultsFlag", !GM_getValue("tacticsResultsFlag"))
        });

        document.getElementById('transfersFilterFlagSelect').addEventListener('click', function () {
            GM_setValue("transfersFilterFlag", !GM_getValue("transfersFilterFlag"))
        });

        document.getElementById('transfersSellerSelect').addEventListener('click', function () {
            GM_setValue("transfersSellerFlag", !GM_getValue("transfersSellerFlag"))
        });



        document.getElementById('show_league_checkbox').addEventListener('click', function () {
            GM_setValue("show_league_selects", !GM_getValue("show_league_selects"))
        });

        document.getElementById('show_tactic_checkbox').addEventListener('click', function () {
            GM_setValue("show_tactic_filter", !GM_getValue("show_tactic_filter"))
        });






        document.getElementById('windowsConfig').addEventListener('click', function () {

            document.getElementById('tabsConfig').checked = !document.getElementById('windowsConfig').checked;

            GM_setValue("windowsConfig", !GM_getValue("windowsConfig"))
            GM_setValue("tabsConfig", !GM_getValue("tabsConfig"))


        });


        document.getElementById('tabsConfig').addEventListener('click', function () {
            document.getElementById('windowsConfig').checked = !document.getElementById('tabsConfig').checked;
            GM_setValue("windowsConfig", !GM_getValue("windowsConfig"))
            GM_setValue("tabsConfig", !GM_getValue("tabsConfig"))


        });





        (function () {
            document.getElementById("slider_input").addEventListener('input', function () {
                document.getElementById("testImage").style.width = document.getElementById("slider_input").value + "px";
                document.getElementById("testImage").style.height = document.getElementById("slider_input").value + "px";

                document.getElementById("sizeImageLeagueSpan").innerText = "(" + document.getElementById("slider_input").value + ")"


                GM_setValue("league_image_size", document.getElementById("slider_input").value)


            });
        })();

    }
    function setLangSportCats() {


        langs.set('es', 'SPANISH');
        langs.set('ar', 'SPANISH')
        langs.set('en', 'ENGLISH');
        langs.set('br', 'PORTUGUES');
        langs.set('pt', 'PORTUGUES');
        langs.set('pl', 'POLISH');
        langs.set('ro', 'ROMANIAN');
        langs.set('tr', 'TURKISH');

        let lanCookie = getCookie("MZLANG");
        if (langs.has(lanCookie)) {
            window.lang = langs.get(lanCookie);
        } else {
            window.lang = "ENGLISH";
        }
        let sportCookie = getSportByMessenger()
        if (sportCookie === "") {
            sportCookie = getCookie("MZSPORT");
        }
        if (sportCookie === "") {
            sportCookie = getSportByLink()
        }
        if (sportCookie === "") {
            sportCookie = getSportByScript()
        }

        let lsport = "F"
        let sport_id = 1;
        if (sportCookie === "hockey") {
            lsport = "H";
            sport_id = 2;
        }

        cats["senior"] = "senior";
        cats["world"] = "seniorw";
        cats["u23"] = "SUB23";
        cats["u21"] = "SUB21";
        cats["u18"] = "SUB18";
        cats["u23_world"] = "SUB23w";
        cats["u21_world"] = "SUB21w";
        cats["u18_world"] = "SUB18w";


        cats_stats["senior"] = "senior";
        cats_stats["world"] = "senior";
        cats_stats["u23"] = "SUB23";
        cats_stats["u21"] = "SUB21";
        cats_stats["u18"] = "SUB18";
        cats_stats["u23_world"] = "SUB23";
        cats_stats["u21_world"] = "SUB21";
        cats_stats["u18_world"] = "SUB18";
        cats_stats["friendlyseries"] = "senior";


        statsKeys["senior_soccer"] = 1
        statsKeys["world_soccer"] = 5
        statsKeys["u23_soccer"] = 3
        statsKeys["u21_soccer"] = 3
        statsKeys["u18_soccer"] = 3
        statsKeys["u23_world_soccer"] = 7
        statsKeys["u21_world_soccer"] = 7
        statsKeys["u18_world_soccer"] = 7
        statsKeys["friendlyseries_soccer"] = 9;
        statsKeys["senior_hockey"] = 2
        statsKeys["world_hockey"] = 6
        statsKeys["u23_hockey"] = 4
        statsKeys["u21_hockey"] = 4
        statsKeys["u18_hockey"] = 4
        statsKeys["u23_world_hockey"] = 8
        statsKeys["u21_world_hockey"] = 8
        statsKeys["u18_world_hockey"] = 8
        statsKeys["friendlyseries_hockey"] = 10;


        window.cats = cats;
        window.sport = sportCookie;
        window.lsport = lsport;
        window.sport_id = sport_id;
        window.userLocal = navigator.languages && navigator.languages.length ? navigator.languages[0] : navigator.language;

    }
    function getSportByLink() {
        let element = document.getElementById("settings-wrapper");
        if (element) {
            let firstLink = element.getElementsByTagName("a")[0];
            if (firstLink) {
                if (firstLink.href.includes("soccer")) {
                    return "hockey"
                } else {
                    return "soccer"
                }
            }
        }
        return ""
    }
    function getSportByScript() {
        const script = document.createElement('script');
        script.textContent = `
    let newElement = document.createElement("input");
        newElement.id= "stx_sport";
        newElement.type = "hidden";
        newElement.value=window.ajaxSport;
        let body = document.body;
        body.appendChild(newElement);

`;
        document.documentElement.appendChild(script);
        script.remove();
        return document.getElementById("stx_sport").value
    }
    function getSportByMessenger() {
        if (document.getElementById("messenger")) {

            if ((document.getElementById("messenger").className === "soccer") || (document.getElementById("messenger").className === "hockey")) {
                return document.getElementById("messenger").className
            }
        }
        return ""
    }
    function getUsernameData() {
        if ((GM_getValue("currency") === undefined) || (GM_getValue("currency") === "")
            || (GM_getValue("soccer_team_id") === undefined) || (GM_getValue("soccer_team_id") === "")
            || (GM_getValue("hockey_team_id") === undefined) || (GM_getValue("hockey_team_id") === "")) {
            let username = document.getElementById("header-username").innerText
            GM_xmlhttpRequest({
                method: "GET",
                url: "https://www.managerzone.com/xml/manager_data.php?sport_id=" + window.sport_id + "&username=" + username,
                headers: {
                    "Content-Type": "application/json",
                    "Cookie": document.cookie
                },
                withCredentials: true,
                onload: function (response) {

                    let parser = new DOMParser();
                    let xmlDoc = parser.parseFromString(response.responseText, "text/xml");
                    let userTeamsData = xmlDoc.getElementsByTagName("Team");
                    let index = 1;

                    if (userTeamsData[0].getAttribute("sport") === "soccer") {
                        GM_setValue("soccer_team_id", userTeamsData[0].getAttribute("teamId"))
                    }
                    if (userTeamsData[0].getAttribute("sport") === "hockey") {
                        GM_setValue("hockey_team_id", userTeamsData[0].getAttribute("teamId"))
                    }


                    if (userTeamsData[1].getAttribute("sport") === "soccer") {
                        GM_setValue("soccer_team_id", userTeamsData[1].getAttribute("teamId"))
                    }
                    if (userTeamsData[1].getAttribute("sport") === "hockey") {
                        GM_setValue("hockey_team_id", userTeamsData[1].getAttribute("teamId"))
                    }



                    if (userTeamsData[0].getAttribute("sport") === window.sport) {
                        index = 0;
                    }
                    GM_xmlhttpRequest({
                        method: "GET",
                        url: "https://www.managerzone.com/xml/team_playerlist.php?sport_id=" + window.sport_id + "&team_id=" + userTeamsData[index].getAttribute("teamId"),
                        headers: {
                            "Content-Type": "application/json",
                            "Cookie": document.cookie
                        },
                        withCredentials: true,
                        onload: function (response) {
                            let parser = new DOMParser();
                            let xmlDoc = parser.parseFromString(response.responseText, "text/xml");
                            let team_data = xmlDoc.getElementsByTagName("TeamPlayers");
                            GM_setValue("currency", team_data[0].getAttribute("teamCurrency"))
                        }
                    });
                }
            });

        }


    }
    function getActualDate() {
        const fechaActual = new Date();
        const year = fechaActual.getFullYear();
        const month = String(fechaActual.getMonth() + 1).padStart(2, '0');
        const day = String(fechaActual.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    function compareVersions(installedVersion, latestVersion) {
        const installedParts = installedVersion.split('.').map(Number);
        const latestParts = latestVersion.split('.').map(Number);
        for (let i = 0; i < Math.max(installedParts.length, latestParts.length); i++) {
            const installed = installedParts[i] || 0;
            const latest = latestParts[i] || 0;
            if (installed < latest) {
                GM_setValue("available_new_version", "yes")
                notifySnackBarNewVersion()
            } else {
                GM_setValue("available_new_version", "no")
            }
        }

    }
    function getParsedValidDateText(text) {
        let initialDate = "undefined"
        let fecha = text
        if (fecha.includes("-")) {

            let [day, month, year] = fecha.split("-");
            initialDate = `${year}-${month}-${day}`;
        }
        if (fecha.includes("/")) {
            let [day, month, year] = fecha.split("/");
            initialDate = `${year}-${month}-${day}`;

        }

        return initialDate



    }
    function notifySnackBar(status, msg) {

        let x = document.getElementById("snackbar_stx");
        let txt = "<img alt='' src='https://statsxente.com/MZ1/View/Images/main_icon.png' width='25px' height='25px'> <span style='color:#f44336; font-size: 17px;'>[Stats Xente Script] </span>"
        txt += msg + "</br>"
        x.innerHTML = txt;
        x.className = "showSnackBar_stx";
        setTimeout(function () { x.className = x.className.replace("showSnackBar_stx", ""); }, 4000);
        let clase = "loader-" + window.sport
        let elementos = document.querySelectorAll('.' + clase);
        elementos.forEach(elemento => elemento.remove());
    }
    function notifySnackBarError(id) {

        let x = document.getElementById("snackbar_stx");
        let txt = "<img alt='' src='https://statsxente.com/MZ1/View/Images/main_icon.png' width='25px' height='25px'> <span style='color:#f44336; font-size: 17px;'>[Stats Xente Script] </span>"
        txt += "Error getting data: " + id + "</br> Pleasee check: <a style='color:#2da8ef;' target='_blank'"
        txt += " href='https://statsxente.com/MZ1/errors/STATS_XENTE_FRECUENT_PROBLEMS.pdf'>HELP</a> or contact with "
        txt += "<a style='color:#2da8ef;' href='https://www.managerzone.com/ajax.php?p=messenger&sub=dialog&uid=8515436&sport=soccer'>@xente</a> on Managerzone"
        x.innerHTML = txt;
        x.className = "showSnackBar_stx";
        setTimeout(function () { x.className = x.className.replace("showSnackBar_stx", ""); }, 4000);
        let clase = "loader-" + window.sport
        let elementos = document.querySelectorAll('.' + clase);
        elementos.forEach(elemento => elemento.remove());
    }
    function getDate(first_of_month) {
        let hoy = new Date();
        let day = "01"
        let year = hoy.getFullYear();
        let month = String(hoy.getMonth() + 1).padStart(2, '0');
        if (!first_of_month) {
            day = String(hoy.getDate()).padStart(2, '0');
        }
        return `${year}-${month}-${day}`
    }
    function notifySnackBarNewVersion() {
        if (GM_getValue("stx_notified_version") !== GM_getValue("stx_latest_version")) {
            GM_setValue("stx_notified_version", GM_getValue("stx_latest_version"))
            let x = document.getElementById("snackbar_stx");
            let txt = "<img alt='' src='https://statsxente.com/MZ1/View/Images/main_icon.png' width='25px' height='25px'> <span style='color:#2da8ef; font-size: 17px;'>Stats Xente Script: </span>New version available</br></br>"
            txt += "<button type='button' id='button-snackbar-update'><i class='bi bi-arrow-down-circle-fill' style='font-style:normal;'>&nbsp;UPDATE&nbsp;</i></button>"
            txt += "&nbsp;<a href='https://www.managerzone.com/?p=forum&sub=topic&topic_id=13032964&forum_id=10&sport=soccer' target='_blank'>"
            txt += "<button type='button' id='button-snackbar-update'><i class='bi bi-eye-fill' style='font-style:normal;'>&nbsp;DETAILS&nbsp;</i></button></a>"
            txt += "</br></br>"
            txt += '<a href="https://www.paypal.com/donate?hosted_button_id=C6JN5W2LHP3Z8" target="_blank">'
            txt += '<img alt="" src=" https://statsxente.com/MZ1/View/Images/paypal_script.png" width="45em" height="45em"/></a>'

            x.innerHTML = txt;
            x.className = "showSnackBar_stx";
            document.getElementById("button-snackbar-update").addEventListener('click', function () {
                GM_setValue("date_checked_version", "-")
                window.open("https://update.greasyfork.org/scripts/491442/Stats%20Xente%20Script.user.js", "_blank");
            });
            setTimeout(function () { x.className = x.className.replace("showSnackBar_stx", ""); }, 8000);
        }
    }
    async function checkScriptVersion() {
        let actual_date = getActualDate()
        if (actual_date !== GM_getValue("date_checked_version")) {
            GM_setValue("date_checked_version", actual_date)
            const greasyForkURL = 'https://greasyfork.org/es/scripts/491442-stats-xente-script';
            fetch(greasyForkURL)
                .then(response => response.text())
                .then(data => {
                    const parser = new DOMParser();
                    const doc = parser.parseFromString(data, 'text/html');
                    const versionElement = doc.querySelector('dd.script-show-version');
                    const latestVersion = versionElement ? versionElement.textContent.trim() : 'No se encontró versión';
                    const installedVersion = GM_info.script.version;
                    GM_setValue("stx_latest_version", latestVersion)
                    compareVersions(installedVersion, latestVersion);
                })
                .catch(error => {
                    console.error('Error al obtener la versión del script:', error);
                });



        }

    }
    function putSortIcon(a, tabla_) {
        let filaEncabezado = tabla_.querySelector('thead tr');
        let celdas = filaEncabezado.getElementsByTagName('th');
        if (celdas.length === 0) {
            celdas = filaEncabezado.getElementsByTagName('td');
        }
        let elementos = tabla_.querySelectorAll('.bi.bi-arrow-down-short');
        elementos.forEach(function (elemento) {
            elemento.remove();
        })

        elementos = tabla_.querySelectorAll('.bi.bi-arrow-up-short');
        elementos.forEach(function (elemento) {
            elemento.remove();
        })



        let iconAsc = '<svg class="bi bi-arrow-up-short" xmlns="http://www.w3.org/2000/svg" fill="currentColor" width="12" height="12" viewBox="0 0 320 512"><!--!Font Awesome Free 6.6.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2024 Fonticons, Inc.--><path d="M182.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-128 128c-9.2 9.2-11.9 22.9-6.9 34.9s16.6 19.8 29.6 19.8l256 0c12.9 0 24.6-7.8 29.6-19.8s2.2-25.7-6.9-34.9l-128-128z"/></svg>'
        let iconDesc = '<svg class="bi bi-arrow-down-short" xmlns="http://www.w3.org/2000/svg" fill="currentColor" width="12" height="12" viewBox="0 0 320 512"><!--!Font Awesome Free 6.6.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2024 Fonticons, Inc.--><path d="M182.6 470.6c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-9.2-9.2-11.9-22.9-6.9-34.9s16.6-19.8 29.6-19.8l256 0c12.9 0 24.6 7.8 29.6 19.8s2.2 25.7-6.9 34.9l-128 128z"/></svg>'

        let icon = iconAsc;
        if (document.getElementById("ord_table").value === "descendente") {
            icon = iconDesc;
        }


        celdas[a].innerHTML = icon + celdas[a].innerHTML;
    }
    function lightenColor(rgb, percent) {
        if (!rgb || typeof rgb !== 'string') {
            return "#e4c800";
        }
        let result = rgb.match(/\d+/g);
        if (!result || result.length < 3) {
            return "#e4c800";
        }
        let r = parseInt(result[0]);
        let g = parseInt(result[1]);
        let b = parseInt(result[2]);

        r = Math.floor(r + (255 - r) * (percent / 100));
        g = Math.floor(g + (255 - g) * (percent / 100));
        b = Math.floor(b + (255 - b) * (percent / 100));

        return "#" + [r, g, b].map(x => {
            const hex = x.toString(16);
            return hex.length === 1 ? "0" + hex : hex;
        }).join("");
    }
    function darkenColor(rgb, percent) {
        if (!rgb || typeof rgb !== 'string') {
            return "#e4c800";
        }
        let result = rgb.match(/\d+/g);
        if (!result || result.length < 3) {
            return "#e4c800";
        }
        // Convertir los valores RGB a enteros
        let r = parseInt(result[0]);
        let g = parseInt(result[1]);
        let b = parseInt(result[2]);

        // Reducir cada componente en un porcentaje
        r = Math.floor(r * (1 - percent / 100));
        g = Math.floor(g * (1 - percent / 100));
        b = Math.floor(b * (1 - percent / 100));

        // Asegurarse de que los valores estén dentro del rango válido (0-255)
        r = Math.max(0, Math.min(255, r));
        g = Math.max(0, Math.min(255, g));
        b = Math.max(0, Math.min(255, b));

        // Convertir de vuelta a hexadecimal y retornar el valor oscuro
        return "#" + [r, g, b].map(x => {
            const hex = x.toString(16);
            return hex.length === 1 ? "0" + hex : hex;
        }).join("");
    }
    function getRowClass(index) {
        return index % 2 === 0 ? "odd" : "even";
    }
    function hoverStarsTM(el) {
        let stars = el.parentNode.querySelectorAll("img");
        let idx = parseInt(el.dataset.index);
        stars.forEach((s, i) => {
            s.src = i < idx ?
                'https://statsxente.com/MZ1/View/Images/star_rayo.png' :
                'https://statsxente.com/MZ1/View/Images/star_rayo_l.png';
        });
    }
    function resetStarsTM(el) {
        let stars = el.parentNode.querySelectorAll("img");
        let selected = parseInt(el.parentNode.dataset.selected || 0);
        stars.forEach((s, i) => {
            s.src = i < selected ?
                'https://statsxente.com/MZ1/View/Images/star_rayo.png' :
                'https://statsxente.com/MZ1/View/Images/star_rayo_l.png';
        });
    }
    function selectStarsTM(el) {
        el.parentNode.dataset.selected = parseInt(el.dataset.index);
        resetStarsTM(el);
    }
    function updatePageInfoTM() {
        document.getElementById("mz_page_info_top").textContent = `Page ${currentPage} / ${totalPages}`;
        document.getElementById("mz_page_info_bottom").textContent = `Page ${currentPage} / ${totalPages}`;
    }
    function goToPageTM(page) {
        currentPage = Math.max(1, Math.min(page, totalPages));
        updatePageInfoTM();
        let offset = (currentPage - 1) * 20;
        loadPageTM(offset)

    }
    function loadPageTM(start) {
        document.getElementById("players_container_stx").innerHTML = ""
        for (let i = start; i < start + 20 && i < searchResults.length; i++) {
            document.getElementById("players_container_stx").appendChild(searchResults[i]);
        }
        if (document.getElementById("gw_run")) { document.getElementById("gw_run").click() }
        if (document.getElementById("stxc_colorize_skills_mobile")) { document.getElementById("stxc_colorize_skills_mobile").click() }
        setTimeout(() => {
            addTeamInfoMarket().then()
        }, 500);
    }
    function playersPageStatsAll() {
        let params = new URLSearchParams(window.location.search)
        let tid = params.get('tid')
        let elementos1 = document.getElementsByClassName('playerContainer')
        for (let i = 0; i < elementos1.length; i++) {
            let playerName = elementos1[i].querySelector('.player_name').textContent
            let ids = elementos1[i].getElementsByClassName('player_id_span')
            let elementos_ = elementos1[i].getElementsByClassName('p_sublinks')
            let txt = '<span id=but' + ids[0].textContent + ' class="player_icon_placeholder"><a href="#" onclick="return false"'
            txt += 'title="Stats Xente" class="player_icon"><span class="player_icon_wrapper">'
            txt += '<span class="player_icon_image" style="background-image: url(\'https://www.statsxente.com/MZ1/View/Images/main_icon_mini.png\'); width: 21px; height: 18px; background-size: auto;'
            txt += 'z-index: 0;"></span><span class="player_icon_text"></span></span></a></span>'


            let color = "#AD4039"
            if (notes.has(ids[0].textContent)) {
                color = "#4c9f34"
            }

            txt+= `<span id="but_stx_notes_${ids[0].textContent}" class="player_icon_placeholder bid_button" style='padding-left:0.25em; cursor:pointer;"'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i id="icon_stx_notes_${ids[0].textContent}" class="fa-duotone fa-note-sticky compare-icon" style="color: ${color};"></i>
</span>
<span class="player_icon_text"></span></span></a></span>`

            let spansCount = [...elementos1[i].getElementsByClassName('skillval')].filter(el => el.classList.length === 1)
            if ((GM_getValue("playerPrice")) &&(spansCount.length>0)) {
                txt +=`<span id="but_stx_prices_${ids[0].textContent}" class="player_icon_placeholder bid_button" style='padding-left:0.25em; cursor:pointer;'>
                    <a class="player_icon"><span class="player_icon_wrapper">
              <span class="fa-stack">
 <i class="fa-duotone fa-circle-dollar compare-icon" style="color: ${color};"></i>
</span>
<span class="player_icon_text"></span></span></a></span>`
            }

            let index = 0
            if (window.stx_device !== "computer") { index = 1 }
            elementos_[index].innerHTML += txt;


            (function (currentId, currentTeamId, currentSport, lang, team_name, player_name) {
                document.getElementById("but" + currentId).addEventListener('click', function () {
                    let link = "https://statsxente.com/MZ1/Functions/tamper_player_stats.php?sport=" + currentSport
                        + "&player_id=" + currentId + "&team_id=" + currentTeamId + "&idioma=" + lang + "&divisa=" + GM_getValue("currency") +
                        "&team_name=" + encodeURIComponent(team_name) + "&player_name=" + encodeURIComponent(player_name)
                    openWindow(link, 0.95, 1.25);
                });
            })(ids[0].textContent, tid, window.sport, window.lang, "[undefined]", playerName);


            document.getElementById("but_stx_notes_"+ids[0].textContent).addEventListener('click', async function () {
                let enlace1 = elementos1[i].querySelector('img[src*="/img/flags/"]');
                let country = enlace1.getAttribute('src').match(/([a-z]{2})\.png$/i)[1];
                injectPlayerNoteModal(ids[0].textContent,elementos1[i].querySelector('.player_name').textContent,country)
            });


            if ((GM_getValue("playerPrice")) &&(spansCount.length>0)) {
                document.getElementById("but_stx_prices_"+ids[0].textContent).addEventListener('click', function () {
                    const spans = [...elementos1[i].getElementsByClassName('skillval')].filter(el => el.classList.length === 1)
                    let textos = [];
                    if(window.sport=="soccer"){
                        for (let i = 0; i < 12; i++) {
                            let span=spans[i].querySelector("span")
                            textos.push(span.textContent.trim());
                        }
                    }else{
                        for (let i = 1; i < 11; i++) {
                            let span=spans[i].querySelector("span")
                            textos.push(span.textContent.trim());
                        }

                    }
                    let resultado = textos.join(',');

                    let url="https://statsxente.com/MZ1/View/marketPriceAnalysis.php?currency=" + GM_getValue("currency","EUR")+"&l="+window.lang+"&sport="
                        +window.sport+"&distance="+GM_getValue("marketDistance","3")+"&skills="+resultado
                    openWindow(url, 0.95, 1.25);
                });

            }

        }

    }
    function getSize(key) {
        let data = GM_getValue(key, "[]");
        return new Blob([data]).size;
    }
    function resetCache(sport) {

        let data = GM_getValue("TMplayersData_" + sport, "[]");
        let bytes = new Blob([data]).size;
        console.log(`Size: ${bytes} bytes / ${(bytes / 1024).toFixed(2)} KB`);

        //DELETE ON NEXT VERSIONS
        if (!data.includes('"value":')) {
            GM_setValue("TMplayersData_" + sport, "[]");
        }

        data = GM_getValue("TMteamsData_" + sport, "[]");
        bytes = new Blob([data]).size;
        console.log(`Size: ${bytes} bytes / ${(bytes / 1024).toFixed(2)} KB`);

        data = GM_getValue("TMplayersFinancesData_" + sport, "[]");
        bytes = new Blob([data]).size;
        console.log(`Size: ${bytes} bytes / ${(bytes / 1024).toFixed(2)} KB`);

        //RESET MONDAY AND THURSDAY
        let now_ = new Date();
        let day = now_.getDay();
        let todayStr = now_.toISOString().slice(0, 10);

        if (day === 1 || day === 4) {
            const lastWeeklyReset = GM_getValue("TM_lastWeeklyReset_" + sport, "");
            if (lastWeeklyReset !== todayStr) {
                GM_setValue("TMteamsData_" + sport, "[]");
                GM_setValue("TM_lastReset_teams" + sport, 0);
                GM_setValue("TM_lastWeeklyReset_" + sport, todayStr);
                teamCache = new Map();
                console.log("Weekly reset done:", todayStr);
                return;
            }
        }



        let now = Date.now();
        let TIME_LIMIT = 48 * 60 * 60 * 1000; //TWO days
        let SIZE_LIMIT = 200
        let playersSize = getSize("TMplayersData_" + sport);
        let teamsSize = getSize("TMteamsData_" + sport);
        let teamsFinancialSize = getSize("TMplayersFinancesData_" + sport);

        //PLAYERS
        let lastReset = GM_getValue("TM_lastReset_players" + sport, 0);
        let shouldReset = (now - lastReset > TIME_LIMIT) || (playersSize > SIZE_LIMIT * 1024);
        if (shouldReset) {
            SIZE_LIMIT
            GM_setValue("TMplayersData_" + sport, "[]");
            GM_setValue("TM_lastReset_players" + sport, now);
            playersCache = new Map();
        }

        //TEAMS
        lastReset = GM_getValue("TM_lastReset_teams" + sport, 0);
        shouldReset = (now - lastReset > TIME_LIMIT) || (teamsSize > SIZE_LIMIT * 1024);
        if (shouldReset) {
            SIZE_LIMIT
            GM_setValue("TMteamsData_" + sport, "[]");
            GM_setValue("TM_lastReset_teams" + sport, now);
            teamCache = new Map();
        }

        //Teams Fianancial
        lastReset = GM_getValue("TM_lastReset_teams_financial" + sport, 0);
        shouldReset = (now - lastReset > TIME_LIMIT) || (teamsFinancialSize > SIZE_LIMIT * 1024);
        if (shouldReset) {
            SIZE_LIMIT
            GM_setValue("TMplayersFinancesData_" + sport, "[]");
            GM_setValue("TM_lastReset_teams_financial" + sport, now);
            teamFinancesCache = new Map();
        }

    }
    function convertCurrency(amount, from, to) {
        return amount * (currencies[to] / currencies[from]);
    }
    function getFinanceColor(rating) {
        const financesColors = {
            A: '#2ecc71',
            B: '#82cc2e',
            C: '#f0d000',
            D: '#f08c00',
            E: '#e85d00',
            F: '#e02020'
        };
        let level = rating?.charAt(0).toUpperCase();
        return financesColors[level] ?? '#ccc';
    }
    function getTrainingPercentage(data_, type) {
        //BASED ON VANJOGE ORIGINAL IDEA
        let data = data_[type]
        let tp = data.sk1 * 0.645
            + data.sk2 * 1.10
            + data.sk3 * 2.10
            + data.sk4 * 3.40
            + data.sk5 * 4.80
            + data.sk6 * 6.666
            + data.sk7 * 9.10
            + data.sk8 * 12.80
            + data.sk9 * 18.18
            + data.sk10 * 24.00;

        if (tp === 0) {
            tp = 100
        }

        let avg = tp / (data.sk1 +
            data.sk2 +
            data.sk3 +
            data.sk4 +
            data.sk5 +
            data.sk6 +
            data.sk7 +
            data.sk8 +
            data.sk9 +
            data.sk10)
        let days = (100 - tp) / avg
        return { "tp": tp, "td": days }
    }
    function processPartialSkills(player, result) {
        const playerId = player.querySelector('.player_id_span').textContent.trim();
        let clase = 'table[class*=player_skills_responsive]'
        if (window.stx_device === "mobile") {
            clase = 'div[class*="responsive-show"]'
        }

        let urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get("p") === "youth_academy") {
            clase = 'div[class*="dg_playerview youth_exchange_"]'
        }

        const elSkills = player.querySelector(clase);
        if (elSkills === null) { return; }
        const skills = elSkills.querySelectorAll('.skill_exact_bar');
        let partial = 0;
        let cont = 0;

        let trainingHistoryMap = result
        let trainingHistoryArr = []
        if (trainingHistoryMap !== undefined) {
            trainingHistoryArr = Array.from(trainingHistoryMap);
        }
        let init_index = -1;
        let contSport=11
        if (window.sport === "hockey") { init_index = 0; contSport=10; }
        let cont1=0;
        var partials=[]
        skills.forEach(skill => {
            if ((cont > init_index) && (cont < contSport)) {
                if((window.sport=="hockey")&&(cont1==0)){cont-=1; cont1++;}
                if (trainingHistoryMap !== undefined) {
                    if (trainingHistoryArr[cont][1]["green"]["tp"] >= 100) {
                        trainingHistoryArr[cont][1]["green"]["tp"] = 0;
                        trainingHistoryArr[cont][1]["green"]["all_time_sum"] = 0;
                    }
                    if (trainingHistoryArr[cont][1]["green"]["all_time_sum"] === 0) {
                        if (trainingHistoryArr[cont][1]["red"]["all_time_sum"] > 0) {
                            partial -= (trainingHistoryArr[cont][1]["red"]["tp"] / 100)
                            partials.push((-trainingHistoryArr[cont][1]["red"]["tp"] / 100));
                        } else {
                            const width = skill.style.width;
                            const widthNumber = parseFloat(width);
                            partial += widthNumber * 0.125;
                            partials.push(widthNumber * 0.125);
                        }
                    } else {
                        partial += (trainingHistoryArr[cont][1]["green"]["tp"] / 100)
                        partials.push(trainingHistoryArr[cont][1]["green"]["tp"] / 100);
                    }
                } else {
                    const width = skill.style.width;
                    const widthNumber = parseFloat(width);
                    partial += widthNumber * 0.125;
                    partials.push(widthNumber * 0.125);
                }
            }
            cont++;
        });
        partialsSkills.set(playerId,partials)
        GM_setValue("partialsSkills_" + window.sport,JSON.stringify([...partialsSkills]));
        let aux = player
        if (window.stx_device === "mobile") {
            aux = elSkills
            if (urlParams.get("p") === "youth_academy") {
                aux = player
            }
        }

        const el = aux.querySelector('.help_button_placeholder');
        const td = el.closest('td');
        const bolds = td.querySelectorAll('.bold');
        const firstBold = bolds[0];

        let count = parseFloat(firstBold.textContent.trim());
        let finalValue = count + partial;

        finalValue = new Intl.NumberFormat(window.userLocal, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(finalValue)

        el.insertAdjacentHTML(
            'beforebegin',
            '| <span class="bold" style="color:red;">' + finalValue + '</span>&nbsp;'
        );
    }
    function setUsernameData(){
        if (document.getElementById("header-username")) {
            GM_setValue("stx_u",document.getElementById("header-username").textContent)
            let style = document.getElementById("header-username").getAttribute("style") || "";
            isCM = badges.some(badge => style.includes(badge));
        }
    }
    function getEmptySkillsDistrib(all_time_sum) {
        let base_obj = { "sk1": 0, "sk2": 0, "sk3": 0, "sk4": 0, "sk5": 0, "sk6": 0, "sk7": 0, "sk8": 0, "sk9": 0, "sk10": 0, "tp": 0, "td": 0, "all_time_sum": all_time_sum, "last_time": 0 }
        return {
            green: { ...base_obj },
            red: { ...base_obj }
        };
    }
    function applyFilters() {
        document.querySelectorAll('.playerContainer').forEach(player => {
            const byPos = player._showByPos !== false;
            const byTag = player._showByTag !== false;
            player.style.display = (byPos && byTag) ? "block" : "none";
        });
    }
    function formatNum(n) {
        if (n >= 1_000_000) return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + "M";
        if (n >= 1_000) return (n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1) + "K";
        return n.toString();
    }
    function getPreviousElement(elem, class_) {
        let el = elem.previousElementSibling
        let maxIterations = 10; // límite
        let i = 0;
        while (el && i < maxIterations && !el.matches(class_)) {
            el = el.previousElementSibling;
            i++;
        }
        return el
    }
    function filterPlayers() {
        const tags = [...document.querySelectorAll('#tag-container .tag span')]
            .map(span => span.textContent.trim().toLowerCase());

        document.querySelectorAll('.playerContainer').forEach(player => {
            const note = player.querySelector('.box_dark.player-note');
            const noteText = note ? note.textContent.trim().toLowerCase() : '';
            const showByTag = tags.length === 0 || tags.every(tag => noteText.includes(tag));

            player._showByTag = showByTag;
        });

        applyFilters();
    }
    function getPreviousElementByTag(elem, tag, class_) {
        let el = elem.previousElementSibling;
        let maxIterations = 10;
        let i = 0;

        while (
            el &&
            i < maxIterations &&
            !el.querySelector(`${tag}.${class_}`)
            ) {
            el = el.previousElementSibling;
            i++;
        }

        return el;
    }
    function filterPosition(triggeredElement) {
        const container = document.getElementById('positionsFilter');
        if (triggeredElement && triggeredElement.id === "posAll") {
            container.querySelectorAll('.statsxente:not(#posAll)').forEach(cb => cb.checked = false);
        } else if (triggeredElement) {
            document.getElementById("posAll").checked = false;
        }

        const selected = [...document.querySelectorAll('.statsxente:checked')].map(el => el.value);
        const posAllChecked = document.getElementById("posAll")?.checked;
        const posNoneChecked = document.getElementById("posNone")?.checked;
        const onTmChecked = document.getElementById("on_tm")?.checked;
        document.querySelectorAll('.playerContainer').forEach(player => {
            const pos = player.querySelector('.player_name')?.dataset.pos;
            const showByPos = posAllChecked
                || selected.includes(pos)
                || (posNoneChecked && (pos === "None" || pos === undefined || pos === "undefined"));
            player._showByPos = onTmChecked? player.querySelector('.player_name')?.dataset.market === "on_tm": showByPos;
        });

        applyFilters();
    }
    function parseDate(str) {
        const [date, time] = str.split(" ");
        const [day, month, year] = date.split("-");
        return new Date(`${year}-${month}-${day}T${time}`);
    }
    function getClassByDeadline(deadline) {
        const deadlineDate = parseDate(deadline);
        const now = new Date();
        return deadlineDate < now ? "directlink" : "popover";
    }
    function openPopupMarket(playerId,playerName) {
        injectPopup();
        document.getElementById('mz-popup-overlay').classList.add('open');
        document.getElementById('mz-player-popup').classList.add('open');
        document.getElementById("popup-loading").innerHTML="Loading player..."
        renderPopupContentMarket(playerId);
        document.getElementById("h3_popup").innerHTML=playerName+" ("+playerId+")"
    }
    async function renderPopupContentMarket(playerId) {
        let data=await getMarketPlayerData(playerId)
        const content = document.getElementById('mz-popup-content');
        content.innerHTML = `
    <div class="popup-header" style="display:none;">
    </div>

    <div class="popup-section" style="margin-top: 2em;">
      <div id="popup-loading" class="popup-loading" style="flex-wrap: wrap;">${data.outerHTML}
</br>
      <button class="stx-btn-nt" id="showInMarket">Show in Market</button>
      </div>

    </div>
  `;

        const element = content.querySelector(".floatLeft");

        if (element) {
            element.classList.remove("floatLeft");
            element.classList.add("playerContainer");
        }


        if(document.getElementById("stxc_colorize_skills_mobile_transfers")){
            document.getElementById("stxc_colorize_skills_mobile_transfers").click()
        }


        document.getElementById('showInMarket').addEventListener('click', () =>{
                window.open(`https://www.managerzone.com/?p=transfer&sub=players&u=${playerId}`,"_blank");
            }
        );

    }
    function upsertPlayerRow(player, num) {
        const trId = `player-${player.playerId}`;
        const rowHtml = `<tr id="${trId}">
<td>${num}</td>
<td><img src="nocache-956/img/flags/15/${player.nationality}.png" alt="" title="" width="15" height="15" style="vertical-align: middle"> ${player.playerName}</td>
<td id="teams_td_${player.teamId}" style="color:black; font-weight: normal; max-width: 120px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><img src="dynimg/badge.php?team_id=${player.teamId}&sport=${window.sport}&location=team_main" alt="" title="" width="15" height="15" style="vertical-align: middle"> ${player.teamName}</td>
${
            player.bidderName !== "-"
                ? `<td id="teams_td_${player.teamId}" style="color:black; font-weight: normal; max-width: 120px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                <img src="dynimg/badge.php?team_id=${player.bidderId}&sport=${window.sport}&location=team_main"
                     alt=""
                     title=""
                     width="15"
                     height="15"
                     style="vertical-align: middle">
                ${player.bidderName}
           </td>`
                : `<td id="teams_td_${player.teamId}" style="color:black; font-weight: normal;">-</td>`
        }
<td style="color:black;  font-weight: normal;">${player.age}</td>
<td style="color: #b8860b; font-weight: 600;">${new Intl.NumberFormat(window.userLocal).format(player.playerValue)}</td>
<td style="color: #2e7d60; font-weight:bold;">${new Intl.NumberFormat(window.userLocal).format(player.lastBid)}</td>
<td style="color: #c0392b;">${player.deadline}</td>
<td><a class="${getClassByDeadline(player.deadline)}" id="ver_${player.playerId}">Show</a></td>
</tr>`;

        const existing = document.getElementById(trId);

        if (existing) {
            const originalCont = existing.querySelector("td:first-child").textContent;
            existing.outerHTML = rowHtml;

            const newRow = document.getElementById(trId);
            if (newRow) {
                newRow.querySelector("td:first-child").textContent = originalCont;
                const computedBg = getComputedStyle(newRow).backgroundColor;
                newRow.style.setProperty("--row-final-bg", computedBg);
                newRow.classList.add("row-fade-in");
                newRow.addEventListener("animationend", () => {
                    newRow.classList.remove("row-fade-in");
                }, { once: true });
            }
        } else {
            document.querySelector("#players-tbody").insertAdjacentHTML("beforeend", rowHtml);
        }

        document.getElementById('ver_'+player.playerId).addEventListener('click', (e) =>{
                let el = document.getElementById('ver_' + player.playerId);
                if (el){
                    if (el.classList.contains('directlink')) {
                        e.preventDefault();
                        e.stopPropagation();
                        window.open(
                            `https://www.managerzone.com/?p=players&pid=${player.playerId}`,
                            "_blank"
                        );

                        return;
                    }
                    e.preventDefault();
                    e.stopPropagation();
                    openPopupMarket(player.playerId,player.playerName);
                }
            }
        );


    }
    function deleteTMMonitoredPlayers(){
        const ahora = new Date();
        for (const [key, value] of tmPlayerLeagues) {
            const [fecha, hora] = value.deadline.split(" ");
            const [dia, mes, anio] = fecha.split("-").map(Number);
            const [horas, minutos] = hora.split(":").map(Number);
            const fechaObjeto = new Date(anio, mes - 1, dia, horas, minutos);
            const diferencia = ahora - fechaObjeto;
            if (diferencia > 24 * 60 * 60 * 1000) {
                tmPlayerLeagues.delete(key);
            }
        }
        GM_setValue("tmPlayerLeagues" + window.sport, JSON.stringify([...tmPlayerLeagues]));
    }
    function injectMonitoredTeamsModal() {
        if (document.getElementById('et-modal-overlay')) return;

        const overlay = document.createElement('div');
        overlay.id = 'et-modal-overlay';
        overlay.className = 'mz-modal-overlay';
        overlay.style.display = 'none';
        overlay.innerHTML = `
        <div class="mz-modal-box">
            <div class="mz-modal-header">
                <span>Monitored Teams</span>
                <button class="mz-modal-close" id="et-modal-close" type="button">&times;</button>
            </div>
            <div class="mz-modal-body">
                <div id="et-add-row">
                    <input type="text" id="et-input" placeholder="User or team id...">
                    <button id="et-add-btn" class="stx-btn-nt" type="button">Add</button>
                </div>
                <div id="et-error"></div>
                <div id="et-loading">Searching team...</div>
                <table class="ntSearch">
                    <thead>
                        <tr>
                            <th class="et-col-num">#</th>
                            <th>User</th>
                            <th>Team</th>
                            <th>League</th>
                            <th class="et-col-del"></th>
                        </tr>
                    </thead>
                    <tbody id="et-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeExcludedTeamsModal();
        });
        document.getElementById('et-modal-close').addEventListener('click', closeExcludedTeamsModal);

        document.getElementById('et-add-btn').addEventListener('click', handleAddTeam);
        document.getElementById('et-input').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleAddTeam();
        });
    }
    function getMonitoredTeams() {
        return GM_getValue("monitoredTeams_"+window.sport, []);
    }
    function saveMonitoredTeams(list) {
        GM_setValue("monitoredTeams_"+window.sport, list);
    }
    function addMonitoredTeam(entry) {
        const list = getMonitoredTeams();

        const exists = list.some(t =>
            (entry.teamId && t.teamId === entry.teamId) ||
            (entry.user && t.user === entry.user)
        );
        if (exists) return false;

        list.push(entry);
        saveMonitoredTeams(list);
        return true;
    }
    function removeExcludedTeam(index) {
        const list = getMonitoredTeams();
        list.splice(index, 1);
        saveMonitoredTeams(list);
    }
    function renderExcludedTeamsTable(highlightLast = false) {
        const tbody = document.getElementById('et-tbody');
        const list = getMonitoredTeams();

        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" id="et-empty">No monitored teams</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map((t, i) => `
        <tr${highlightLast && i === list.length - 1 ? ' class="row-fade-in"' : ''}>
            <td class="et-col-num">${i + 1}</td>
            <td><img alt='' src="nocache-952/img/flags/15/${escapeHtml(t.country.toLowerCase() || 'dc')}.png" width="15" height="15">${escapeHtml(t.user || '-')}</td>
            <td>${escapeHtml(t.teamName || '-')}</td>
            <td>${escapeHtml(t.league || '-')}</td>
            <td class="et-col-del">
                <button class="mz-excl-del" data-index="${i}" type="button" title="Quitar">🗑</button>
            </td>
        </tr>
    `).join('');

        tbody.querySelectorAll('.mz-excl-del').forEach(btn => {
            btn.addEventListener('click', () => {
                removeExcludedTeam(parseInt(btn.dataset.index, 10));
                renderExcludedTeamsTable();
            });
        });
    }
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
    async function handleAddTeam() {
        const input = document.getElementById('et-input');
        const value = input.value.trim();


        hideError();

        if (!value) return;

        let aux_list=GM_getValue("monitoredTeams_"+window.sport,[]);
        if(aux_list.length>=15){
            showError('You have reached the maximum teams allowed to monitorize');
            return;
        }

        const addBtn = document.getElementById('et-add-btn');
        addBtn.disabled = true;
        showLoading(true);

        try {
            const isTeamId = /^\d+$/.test(value);
            const lookup = await resolveTeamInput(value, isTeamId);

            if (!lookup) {
                showError('No teams found');
                return;
            }

            const entry = {
                user: isTeamId ? (lookup.user || '') : value,
                teamId: isTeamId ? value : (lookup.teamId || ''),
                teamName: lookup.teamName || '-',
                country: lookup.country || 'dc',
                league: lookup.league || '-'
            };

            const added = addMonitoredTeam(entry);
            if (!added) {
                showError('This team already exist on list');
                return;
            }

            input.value = '';
            renderExcludedTeamsTable(true); // resalta la fila nueva con row-fade-in
            input.focus();
        } catch (err) {
            console.error('Error searching team:', err);
            showError('Error searching team see console');
        } finally {
            addBtn.disabled = false;
            showLoading(false);
        }
    }
    function showError(msg) {
        const el = document.getElementById('et-error');
        el.textContent = msg;
        el.style.display = 'block';
    }
    function fetchXml(url) {
        return fetch(url)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Fetch fallido (${response.status}): ${url}`);
                }
                return response.text();
            })
            .then(xmlText => new DOMParser().parseFromString(xmlText, "application/xml"));
    }
    function hideError() {
        document.getElementById('et-error').style.display = 'none';
    }
    function hayOverlap(el1, el2) {
        const r1 = el1.getBoundingClientRect();
        const r2 = el2.getBoundingClientRect();

        return !(
            r1.right < r2.left ||
            r1.left > r2.right ||
            r1.bottom < r2.top ||
            r1.top > r2.bottom
        );
    }
    function checkOverlap(el1,el2) {
        if (hayOverlap(el1, el2)) {
            // Hay solapamiento -> aplicamos la lógica de ocultar por defecto
            el1.style.display = 'none';

            const hoverTarget = el1.parentElement;

            hoverTarget.addEventListener('mouseenter', () => {
                el1.style.display = 'block';
            });

            hoverTarget.addEventListener('mouseleave', () => {
                el1.style.display = 'none';
            });
        }
        // Si no hay solapamiento, no tocamos nada: se queda visible como siempre
    }
    function showLoading(state) {
        document.getElementById('et-loading').style.display = state ? 'block' : 'none';
    }
    function openMonitoredTeamsModal() {
        const overlay = document.getElementById('et-modal-overlay');
        overlay.style.display = 'flex';
        renderExcludedTeamsTable();
        document.getElementById('et-input').value = '';
        hideError();
        document.getElementById('et-input').focus();
    }
    function closeExcludedTeamsModal() {
        document.getElementById('et-modal-overlay').style.display = 'none';
        document.getElementById('et-modal-overlay').remove()
    }
    function deletePasedExcludedPLayers(){

        if(autoDeleteDaysLimit>0){
            let ahora = Date.now();
            let limiteMs = autoDeleteDaysLimit * 24 * 60 * 60 * 1000;
            for (let [key, datos] of excludedPlayers) {
                if (ahora - datos.date > limiteMs) {
                    excludedPlayers.delete(key);
                }
            }
            GM_setValue("excludedPlayers_" + window.sport,JSON.stringify([...excludedPlayers]));
        }


    }
    async function resolveTeamInput(value, isTeamId) {
        const url = isTeamId
            ? `https://www.managerzone.com/xml/manager_data.php?sport_id=${window.sport_id}&team_id=${value}`
            : `https://www.managerzone.com/xml/manager_data.php?sport_id=${window.sport_id}&username=${value}`;
        const res = await fetch(url);
        const xmlText = await res.text();
        const xml = new DOMParser().parseFromString(xmlText, 'application/xml');
        const userDataEl = xml.querySelector('UserData');
        if (!userDataEl) return null;
        const teamEls = Array.from(xml.querySelectorAll('Team'));
        const teamEl = teamEls.find(t => t.getAttribute('sport') === window.sport) || teamEls[0];
        if (!teamEl) return null;
        return {
            user: userDataEl.getAttribute('username') || '',
            teamId: teamEl.getAttribute('teamId') || '',
            teamName: teamEl.getAttribute('teamName') || '',
            country: userDataEl.getAttribute('countryShortname') || 'dc',
            league: teamEl.getAttribute('seriesName') || ''
        };
    }
    function injectPlayerNoteModal(player_id,playerName,country) {
        if (document.getElementById('et-modal-overlay')) return;
        let note="";
        if (notes.has(player_id)) {
            note=notes.get(player_id).note
        }
        let size="80%"
        if (window.stx_device === "computer") {
            size="50%"
        }
        const overlay = document.createElement('div');
        overlay.id = 'et-modal-overlay';
        overlay.className = 'mz-modal-overlay';
        overlay.style.display = 'none';
        overlay.innerHTML = `
        <div class="mz-modal-box" style="min-width:${size};">
            <div class="mz-modal-header">
                <span id="pn-modal-title">Player Note</span>
                <button class="mz-modal-close" id="pn-modal-close" type="button">&times;</button>
            </div>
            <div class="mz-modal-body" style="">
 <textarea id="pn-textarea" rows="6" style="width:100%;box-sizing:border-box; resize:vertical; font-size:1rem; padding:8px; background-color: #f0f8ff; color: #333;
    font-size: 16px;
    border: 2px solid #ccc;
    border-radius: 5px;
    padding: 10px;" placeholder="Write a note about this player...">${note}</textarea>
            </div>
            <div class="mz-modal-footer" style="margin: 0 auto; padding-bottom: 0.5em;">
                <button class="stx-btn-nt"  id="pn-save-btn" type="button">Save</button>
                <button class="stx-btn-nt"  id="pn-delete-btn" type="button">Delete</button>
            </div>
        </div>
    `;
        document.body.appendChild(overlay);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeExcludedTeamsModal();
        });
        document.getElementById('pn-modal-close').addEventListener('click', closeExcludedTeamsModal);
        //document.getElementById('pn-save-btn').addEventListener('click', handleSaveNote);

        document.getElementById("pn-save-btn").addEventListener('click', function (e) {

            notes.set(player_id, {
                playerName: playerName,
                country: country,
                note:document.getElementById("pn-textarea").value,
                date: Date.now()
            });

            GM_setValue("notesPlayers_" + window.sport,JSON.stringify([...notes]));
            document.getElementById("icon_stx_notes_"+player_id).style.color="#4c9f34"
            closeExcludedTeamsModal()
        });

        document.getElementById("pn-delete-btn").addEventListener('click', function (e) {
            if(notes.has(player_id)){
                notes.delete(player_id)
                GM_setValue("notesPlayers_" + window.sport,JSON.stringify([...notes]));
                document.getElementById("icon_stx_notes_"+player_id).style.color="#AD4039"
                closeExcludedTeamsModal()

            }
        });

        overlay.style.display = 'flex';
    }
    function injectExcludedPlayers() {
        if (document.getElementById('et-modal-overlay')) return;

        const overlay = document.createElement('div');
        overlay.id = 'et-modal-overlay';
        overlay.className = 'mz-modal-overlay';
        overlay.style.display = 'none';
        overlay.innerHTML = `
        <div class="mz-modal-box" style="min-width:50%;">
            <div class="mz-modal-header">
                <span>Excluded Players</span>
                <button class="mz-modal-close" id="et-modal-close" type="button">&times;</button>
            </div>
            <div class="mz-modal-body">
                <table class="ntSearch">
                    <thead>
                        <tr>
                            <th class="et-col-num">#</th>
                            <th>Player Id</th>
                            <th>Player Name</th>
                            <th>Team</th>
                            <th class="et-col-del"></th>
                        </tr>
                    </thead>
                    <tbody id="et-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeExcludedTeamsModal();
        });
        document.getElementById('et-modal-close').addEventListener('click', closeExcludedTeamsModal);

        /*document.getElementById('et-add-btn').addEventListener('click', handleAddTeam);
        document.getElementById('et-input').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleAddTeam();
        });*/
    }
    function renderExcludedPlayersTable(highlightLast = false) {
        const tbody = document.getElementById('et-tbody');
        excludedPlayers = new Map(JSON.parse(GM_getValue("excludedPlayers_"+window.sport, "[]")));
        const list = Array.from(excludedPlayers, ([playerId, datos]) => ({
            playerId: playerId,
            ...datos
        }));


        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" id="et-empty">No excluded players</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map((t, i) => `
        <tr${highlightLast && i === list.length - 1 ? ' class="row-fade-in"' : ''}>
            <td class="et-col-num">${i + 1}</td>
            <td>${escapeHtml(t.playerId || '-')}</td>
            <td><img alt='' src="nocache-952/img/flags/15/${escapeHtml(t.country.toLowerCase() || 'dc')}.png" width="15" height="15"> ${escapeHtml(t.playerName || '-')}</td>
            <td>${escapeHtml(t.teamName || '-')}</td>
            <td class="et-col-del">
                <button class="mz-excl-del" data-index="${t.playerId}" type="button" title="Quitar">🗑</button>
            </td>
        </tr>
    `).join('');

        tbody.querySelectorAll('.mz-excl-del').forEach(btn => {
            btn.addEventListener('click', () => {
                removeExcludedPlayer(btn.dataset.index);
                renderExcludedPlayersTable();
            });
        });
    }
    function removeExcludedPlayer(key) {
        excludedPlayers.delete(key);
        GM_setValue("excludedPlayers_" + window.sport,JSON.stringify([...excludedPlayers]));
    }
    function openExcludedPlayersModal() {
        const overlay = document.getElementById('et-modal-overlay');
        overlay.style.display = 'flex';
        renderExcludedPlayersTable();

    }
    function injectNoteslayers() {
        if (document.getElementById('et-modal-overlay')) return;

        const overlay = document.createElement('div');
        overlay.id = 'et-modal-overlay';
        overlay.className = 'mz-modal-overlay';
        overlay.style.display = 'none';
        overlay.innerHTML = `
        <div class="mz-modal-box" style="min-width:80%">
            <div class="mz-modal-header">
                <span>Players Notes</span>
                <button class="mz-modal-close" id="et-modal-close" type="button">&times;</button>
            </div>
            <div class="mz-modal-body">
                <table class="ntSearch">
                    <thead>
                        <tr>
                            <th class="et-col-num">#</th>
                            <th>Player Id</th>
                            <th>Player Name</th>
                            <th>Note</th>
                            <th class="et-col-del"></th>
                        </tr>
                    </thead>
                    <tbody id="et-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeExcludedTeamsModal();
        });
        document.getElementById('et-modal-close').addEventListener('click', closeExcludedTeamsModal);

        /*document.getElementById('et-add-btn').addEventListener('click', handleAddTeam);
        document.getElementById('et-input').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleAddTeam();
        });*/
    }
    function renderNotesPlayersTable(highlightLast = false) {
        const tbody = document.getElementById('et-tbody');
        let excluded = new Map(JSON.parse(GM_getValue("notesPlayers_"+window.sport, "[]")));
        const list = Array.from(excluded, ([playerId, datos]) => ({
            playerId: playerId,
            ...datos
        }));

        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" id="et-empty">No players notes</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map((t, i) => `
        <tr${highlightLast && i === list.length - 1 ? ' class="row-fade-in"' : ''}>
            <td class="et-col-num">${i + 1}</td>
            <td style="width:2em; max-width:2em;">${escapeHtml(t.playerId || '-')}</td>
            <td style="width:11.5em; max-width:11.5em;"><img alt='' src="nocache-952/img/flags/15/${escapeHtml(t.country.toLowerCase() || 'dc')}.png" width="15" height="15"> ${escapeHtml(t.playerName || '-')}</td>
            <td>${escapeHtml(t.note || '-')}</td>
            <td class="et-col-del">
                <button class="mz-excl-del" data-index="${t.playerId}" type="button" title="Quitar">🗑</button>
            </td>
        </tr>
    `).join('');

        tbody.querySelectorAll('.mz-excl-del').forEach(btn => {
            btn.addEventListener('click', () => {
                removeNotesPlayer(btn.dataset.index);
                renderNotesPlayersTable();
            });
        });
    }
    function removeNotesPlayer(key) {
        let excluded = new Map(JSON.parse(GM_getValue("notesPlayers_"+window.sport, "[]")));
        excluded.delete(key);
        GM_setValue("notesPlayers_" + window.sport,JSON.stringify([...excluded]));
    }
    function openNotesPlayersModal() {
        const overlay = document.getElementById('et-modal-overlay');
        overlay.style.display = 'flex';
        renderNotesPlayersTable();
    }
    function setCSSStyles() {
        let link = document.createElement('link');
        link.href = 'https://fonts.googleapis.com/css?family=Roboto&display=swap';
        link.rel = 'stylesheet';

        let link1 = document.createElement('link');
        link1.href = 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.3.0/font/bootstrap-icons.css';
        link1.rel = 'stylesheet';
        document.head.appendChild(link)
        document.head.appendChild(link1)

        let inputHidden = document.createElement('input');
        inputHidden.type = 'hidden';
        inputHidden.id = 'ord_table';
        inputHidden.value = 'ascendente';
        document.body.appendChild(inputHidden);
        GM_addStyle(`#snackbar_stx {
  visibility: hidden;
  position: fixed;
  align-items: center;
  left: 50%;
  transform: translate(-50%, -50%);
  min-width: 350px;
  background-color: #323232;
  color: #ffffffb3;
  text-align: center;
  border-radius: 2px;
  padding: 16px;
  z-index: 1;
  bottom: 30px;
  font-size: 17px;
  border-radius: 5px;
  box-shadow: 0 3px 5px -1px #0003, 0 6px 10px #00000024, 0 1px 18px #0000001f;
}

#snackbar_stx.showSnackBar_stx {
  visibility: visible;
  -webkit-animation: fadein 0.5s, fadeout 0.5s 8s forwards;
  animation: fadein 0.5s, fadeout 0.5s 8s forwards;
}

@-webkit-keyframes fadein {
  from {bottom: 0; opacity: 0;}
  to {bottom: 30px; opacity: 1;}
}

@keyframes fadein {
  from {bottom: 0; opacity: 0;}
  to {bottom: 30px; opacity: 1;}
}

@-webkit-keyframes fadeout {
  from {bottom: 30px; opacity: 1;}
  to {bottom: 0; opacity: 0;}
}

@keyframes fadeout {
  from {bottom: 30px; opacity: 1;}
  to {bottom: 0; opacity: 0;}
}


.divAlert {
  width: 75%;
  padding: 4px 3px;
  border-radius: 4px;
  border-style: solid;
  border-width: 1px;
  font-size: 13px;
    background-color: #ffc107;
    color: #161515;
    border-color: #ffffff;
    font-weight: bold;
    text-shadow: 1px 1px #ffffff;
}.modal_cargando-stx {
        display: none;
        position: fixed;
        z-index: 150;
        padding-top: 25px;
        left: 0;
        top: 0;
        width: 100%;
        height: 100%;
        overflow: auto;
        background-color: rgb(0, 0, 0);
        background-color: rgba(0, 0, 0, 0.75);
        justify-content: center;
        align-items: center;
    }

    .modal-content_cargando-stx {
    position:relative;
border-radius:7px;
        background-color: #fefefe00;
        width: 90%;
        height: 40%;
        display: flex;
        justify-content: center;
        align-items: center;
    }


.btn-save{
width:8em;
border-color:transparent;
border-radius: 3px;
  display: inline-block;
  padding: 10px 5px;
  text-shadow: 0 1px 0 rgba(255,255,255,0.3);
  box-shadow: 0 1px 1px rgba(0,0,0,0.3);
  cursor:pointer;
  color: white;
  font-family: 'Roboto', sans-serif;
  background-color: #3CC93F;
}
.btn-save:hover{
  background-color: #37B839;
}
.btn-save:active{
  background-color: #29962A;
}


.btn-update{
width:8em;
border-color:transparent;
border-radius: 3px;
  display: inline-block;
  padding: 10px 5px;
  text-shadow: 0 1px 0 rgba(255,255,255,0.3);
  box-shadow: 0 1px 1px rgba(0,0,0,0.3);
  cursor:pointer;
  color: white;
  font-family: 'Roboto', sans-serif;
  background-color: #2da8ef;
}
.btn-update:hover{
  background-color: #2187c2;
}
.btn-update:active{
  background-color: #2187c2;
}


.btn-comp-fed{
width:17em;
font-family: 'Roboto', sans-serif;
border:1px solid black;
border-radius: 5px;
  display: inline-block;
  padding: 7px 3px;
  cursor:pointer;
  color: white;
  background-color: #2da8ef;
}
.btn-comp-fed:hover{
  background-color: #2187c2;
}
.btn-comp-fed:active{
  background-color: #2187c2;
}

.btn-delete{
width:8em;
border-color:transparent;
border-radius: 3px;
  display: inline-block;
  padding: 10px 5px;
  text-decoration: none;
  text-shadow: 0 1px 0 rgba(255,255,255,0.3);
  box-shadow: 0 1px 1px rgba(0,0,0,0.3);
  cursor:pointer;
  color: white;
  font-family: 'Roboto', sans-serif;
  background-color: #e6413e;
}
.btn-delete:hover{
  background-color: #C93832;
}
.btn-delete:active{
  background-color: #ad2a24;
}

    .cerrar {
    position: absolute;
    top: 0;
    right: 0;
    padding: 5px;
    cursor: pointer;
    color: #fff;
  }

    .close_cargando-stx {
        color: #aaaaaa;
        float: right;
        font-size: 28px;
        font-weight: bold;
    }

    .close_cargando-stx:hover,
    .close_cargando-stx:focus {
        color: #000;
        text-decoration: none;
        cursor: pointer;
    }.stx_legend {
    z-index:300;
    position: fixed;
    bottom: 60%;
    right: 1px;
    border: 1px solid #2bacf5;
  padding-right: 13px;
    padding-left: 3px;
    padding-top: 3px;
     padding-bottom: 3px;
    width: 14px;
    font-size: 13px;
    border-radius: 4px;
    text-shadow: 1px 1px 3px #676767;
    background-color: #246355;
    color: #246355;
    cursor: default;
         cursor: pointer;
}.loader {
  width: 100%;
  height: 15px;
  border-radius: 40px;
  color: #ffc107;
  border: 2px solid;
  position: relative;
  overflow: hidden;
}
.loader::before {
  content: "";
  position: absolute;
  margin: 2px;
  width: 14px;
  top: 0;
  bottom: 0;
  left: -20px;
  border-radius: inherit;
  background: currentColor;
  box-shadow: -10px 0 12px 3px currentColor;
  clip-path: polygon(0 5%, 100% 0,100% 100%,0 95%,-30px 50%);
  animation: l14 1s infinite linear;
}
@keyframes l14 {
  100% {left: calc(100% + 20px)}
}
.containerPeqAmarillo {
  text-wrap: nowrap;
  display: block;
  position: relative;
  padding-left: 27px;
  margin-bottom: 12px;
  font-size:small;
  padding-top:5px;
  cursor: pointer;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
}

.containerPeqAmarillo input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 0;
  width: 0;
}

.checkmarkPeqAmarillo {
  position: absolute;
  top: 0;
  left: 0;
  height: 25px;
  width: 25px;
  background-color: #a1a1a1;
}

.containerPeqAmarillo:hover input ~ .checkmarkPeqAmarillo {
  background-color: #5c5151;
}

.containerPeqAmarillo input:checked ~ .checkmarkPeqAmarillo {
  background-color: #FFCC00;
}

.checkmarkPeqAmarillo:after {
  content: "";
  position: absolute;
  display: none;
}

.containerPeqAmarillo input:checked ~ .checkmarkPeqAmarillo:after {
  display: block;
}

.containerPeqAmarillo .checkmarkPeqAmarillo:after {
  left: 9px;
  top: 5px;
  width: 5px;
  height: 10px;
  border: solid white;
  border-width: 0 3px 3px 0;
  -webkit-transform: rotate(45deg);
  -ms-transform: rotate(45deg);
  transform: rotate(45deg);
}
#showMenu {
    text-align: left;
    border-collapse: collapse;
    width: 75%;
    font-size: 14px;
    font-family: 'Roboto', sans-serif
  }

  #showMenu td {
    background-color: white;
  }

  #showMenu thead {
    background-color: #246355;
    border-bottom: solid 2px #0F362D;
    color: white;
  }

  #showMenu tfoot {
    font-family: 'Righteous', cursive;
    background-color: #246355;
    border-bottom: solid 5px #0F362D;
    font-size: 13px;
    color: white;
  }



  #showMenu tr td,
  th {
    border-top-right-radius: 0;
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }

  #showMenu th:first-child {
    border-top-left-radius: 5px;
  }

  #showMenu th:last-child {
    border-top-right-radius: 5px;
  }

  #showMenu tr {
    background-color: transparent;
    border-color: transparent;
    font-family: 'Roboto';
  }

  #show3{

  width: 75%;
  background-color: transparent;
      border-collapse: separate;
    border-spacing: 0;
  }



  #show3 td {
    background-color: white;
  }

 #show3 tr:last-child td:last-child {
    border-bottom-right-radius: 5px;
}


#show3 tr:last-child td:first-child {
    border-bottom-left-radius: 5px;
}

.caja_mensaje_50 {
    font-family: 'Roboto', sans-serif;
    background: #98D398;
    color: #FFFFFF;
    font-weight: bold;
    padding: 4px;
    text-align: center;
    width: 50%;
    font-size: 2.0em;
    border-radius: 5px;
}

.modal_div_content_main{
width: 100%;
background-color: #f2f2f2;
    min-height: 115px;
    border-radius: 5px;
}




  .expandable-icon {
    right: 0px;
    top: 0px;
    transform: rotateZ(45deg);
    border-radius: 5px;
    width: 20px;
    height: 20px;
    background: rgb(12, 47, 94);
    transition: all .3s;
  }

.expandable-item.active .expandable-icon{
  transform: rotateZ(0);
}

  .expandable-icon .line {
    width: 15px;
    height: 2px;
    background: white;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    margin: auto;
    transition: all .4s;
  }

  .expandable-icon .line:nth-child(1) {
    transform: rotateZ(45deg);
  }

  .expandable-icon .line:nth-child(2) {
    transform: rotateZ(-45deg);
  }


    .imgMiddle {
      display: inline-block;
      vertical-align: middle;
    }

    .textMiddle {
      display: inline-block;
      vertical-align: middle;
    }


     table.matchValuesTable {
        border-collapse: collapse;
        width: 80%;
        margin: 5px 0;
        z-index:20;
        position: relative;

    }
    table.matchValuesTable th, table.matchValuesTable td {
        border: 1px solid #ddd;
        text-align: center;
        padding: 6px;
         border: 0px;
    }
    table.matchValuesTable th {
        background-color: #e4c800;
        color: white;
         border: 0px;
    }

    table.matchValuesTable th:first-child {
  border-top: none;
}


#button-snackbar-update{
color: #2da8ef;
background-color: transparent;
border: 1px solid #2da8ef;
padding: .15rem .50rem;
font-size: 0.90rem;
line-height: 1.5;
border-radius: .25rem;
cursor:pointer;
}

#button-snackbar-update:hover{
color: white;
background-color: #2da8ef;
border: 1px solid #2da8ef;
padding: .15rem .50rem;
font-size: 0.90rem;
line-height: 1.5;
border-radius: .25rem;
cursor:pointer;
}.loader-soccer {
  width: 100%;
  height: 15px;
  border-radius: 40px;
  color: #5d7f13;
  border: 2px solid;
  position: relative;
  overflow: hidden;
}
.loader-soccer::before {
  content: "";
  position: absolute;
  margin: 2px;
  width: 14px;
  top: 0;
  bottom: 0;
  left: -20px;
  border-radius: inherit;
  background: currentColor;
  box-shadow: -10px 0 12px 3px currentColor;
  clip-path: polygon(0 5%, 100% 0,100% 100%,0 95%,-30px 50%);
  animation: l14 1s infinite linear;
}

.loader-hockey {
  width: 100%;
  height: 15px;
  border-radius: 40px;
  color: #148cac;
  border: 2px solid;
  position: relative;
  overflow: hidden;
}
.loader-hockey::before {
  content: "";
  position: absolute;
  margin: 2px;
  width: 14px;
  top: 0;
  bottom: 0;
  left: -20px;
  border-radius: inherit;
  background: currentColor;
  box-shadow: -10px 0 12px 3px currentColor;
  clip-path: polygon(0 5%, 100% 0,100% 100%,0 95%,-30px 50%);
  animation: l14 1s infinite linear;
}
@keyframes l14 {
  100% {left: calc(100% + 20px)}
}


.statsxente  { accent-color: ${GM_getValue("bg_native")}; display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color:  ${GM_getValue("color_native")}; cursor: pointer; }
    .statsxente1 { accent-color: ${GM_getValue("bg_native")}; display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color:  ${GM_getValue("color_native")}; cursor: pointer; }


.stx-progress-bar {
 text-align: center;
  margin-top:5px;
  position: relative;
  width: 70%;
  height: 1.25em;
  background-color: #e0e0e0 !important;
  border-radius: 4px;
  overflow: hidden;
}

.stx-progress-fill {
  height: 100%;
  background-color: #5d7f13 !important;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.stx-progress-label {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 10px;
  color: #fff;
  font-weight: bold;
  z-index: 1;
  white-space: nowrap;
  text-shadow: 0 0 3px #000, 0 0 3px #000;
}

  input[type="color"] {
  width: 1.75em;
  height: 1.75em;
  padding: 1px 2px;
  border-radius: 4px;
  border:1px solid ${GM_getValue("bg_native")};
  cursor: pointer;
  vertical-align: middle;
  margin-right: 4px;
}

#positionsFilter {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 8px 16px;
    padding: 8px;
    margin: 0 auto;
}

#positionsFilter label {
    display: flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    white-space: nowrap;
}

@media (max-width: 480px) {
    #positionsFilter {
        gap: 6px 10px;
    }
}

#clear-tags{
    background: #ff9d9d;
    color: black;
    border: 1px solid black;
    border-radius: 6px;
    cursor: pointer;
    padding: 3px 5px;
}

#save-tag-btn{
    background:#bdffb7;
    color: black;
    border: 1px solid black;
    border-radius: 6px;
    cursor: pointer;
    padding: 4px 8px;
}

#show-saved-btn{
    background:#bfc2ff;
    color: black;
    border: 1px solid black;
    border-radius: 6px;
    cursor: pointer;
    padding: 4px 8px;
}

#tag-input-box {
  width: 95%;
  padding: 8px 12px;
  font-size: 15px;
  border: 0.5px solid #ccc;
  border-radius: 8px;
  outline: none;
  box-sizing: border-box;
}

#tag-input-box:focus {
  box-shadow: 0 0 0 2px #ccc;
}

#tag-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  min-height: 36px;
  margin-left: 5px;
  padding-bottom: 5px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  background: #e6f1fb;
  color: #185fa5;
  border: 0.5px solid #85b7eb;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
}

.tag button {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;W
  color: #185fa5;
  font-size: 15px;
  line-height: 1;
  opacity: 0.7;
}

.tag button:hover {
  opacity: 1;
}




#csw { padding-left:2px; position: relative; display: inline-block; }
#ctrigger {
  width: auto;
  height: 20px; cursor: pointer;
  border: 1px solid #ccc;
  border-radius: 8px;
  background: #fff;
  display: flex; align-items: center; justify-content: center;
}
#ctrigger .swatch {
  padding-left:2px;
  border: 1px solid #000000;
  width: 2.5em;
  height:2em;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  color: #fff;
  text-shadow: 0px 0px 3px rgba(0,0,0,0.5);
  letter-spacing: 0.5px;
  white-space: nowrap;
}
#cdropdown {
  display: none; position: absolute; top: calc(100% + 4px); left: 0;
  background: #e4e4e4;
  border: 1px solid #4d4a4a;
  border-radius: 8px;
  padding: 6px; z-index: 999;
  flex-wrap: wrap; gap: 6px;
}
#cdropdown.open { display: inline-flex; flex-wrap: nowrap;}
.coption {
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  text-shadow: 0px 0px 3px rgba(0,0,0,0.5);
  letter-spacing: 0.5px;
  white-space: nowrap;
  width: 1.75em; height: 1.25em; border-radius: 4px; cursor: pointer;
  border: 2px solid transparent; flex-shrink: 0;
  transition: transform 0.1s;
}
.coption:hover { transform: scale(1.15); }
.coption.selected { border-color: #333; }


#tmstx-trigger-btn {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 99998;
      padding: 10px 18px;
      background: #2563eb;
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-family: system-ui, sans-serif;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(0,0,0,0.18);
      transition: background 0.15s;
    }
    #tmstx-trigger-btn:hover { background: #1d4ed8; }

    #tmstx-overlay {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: rgba(0, 0, 0, 0.45);
      align-items: center;
      justify-content: center;
    }
    #tmstx-overlay.open { display: flex; }

    #tmstx-modal {
      background: #fff;
      border-radius: 12px;
      padding: 24px 28px;
      min-width: 280px;
      max-width: 340px;
      width: 100%;
      box-shadow: 0 8px 32px rgba(0,0,0,0.18);
      font-family: system-ui, sans-serif;
      position: relative;
    }

    #tmstx-modal h3 {
      margin: 0 0 18px;
      font-size: 15px;
      font-weight: 600;
      color: #111827;
    }

    .tmstx-checkbox-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 0;
      border-bottom: 0.5px solid #e5e7eb;
      cursor: pointer;
    }
    .tmstx-checkbox-row:last-of-type { border-bottom: none; }

    .tmstx-checkbox-row input[type="checkbox"] {
      width: 16px;
      height: 16px;
      accent-color:  ${GM_getValue("bg_native")};
      cursor: pointer;
      flex-shrink: 0;
    }

    .tmstx-checkbox-row label {
      font-size: 14px;
      color: #374151;
      cursor: pointer;
      user-select: none;
    }

    #tmstx-create-btn {
      margin-top: 20px;
      width: 100%;
      padding: 9px 0;
      background:  ${GM_getValue("bg_native")};
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-family: system-ui, sans-serif;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.15s;
    }
    #tmstx-create-btn:hover { filter: brightness(75%); }

    #tmstx-close-btn {
      position: absolute;
      top: 14px;
      right: 16px;
      background: none;
      border: none;
      font-size: 18px;
      color: #9ca3af;
      cursor: pointer;
      line-height: 1;
      padding: 0;
    }
    #tmstx-close-btn:hover { color: #374151; }










/* Tabla principal */
.ntSearch {
    width: 100%;
   border-collapse: separate;
    border-spacing: 0;
    font-family: Arial, sans-serif;
    font-size: 12px;
    background: #1a1a2e;
    color: #e0e0e0;
    border-radius: 8px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.4);
}

/* Cabecera */
.ntSearch thead tr {
    background: ${GM_getValue("bg_native")};
    color: ${GM_getValue("color_native")};
    text-transform: uppercase;
    font-size: 11px;
    letter-spacing: 0.5px;
}

.ntSearch thead th {
    padding: 10px 4px;
    text-align: left;
    border-bottom: 3px solid black;
    font-weight: 700;
    white-space: nowrap;
    color:  ${GM_getValue("color_native")};
    position: sticky;
    top: 0;
    z-index: 7;
    background: ${GM_getValue("bg_native")};
}

/* Filas odd/even */
.ntSearch tbody tr:nth-child(odd) {
    background: #ffffff;
}

.ntSearch tbody tr:nth-child(even) {
    background: #e8e8e8;
}

.ntSearch tbody tr:hover {
    background: #fff3b0;
    cursor: pointer;
}

/* Celdas */
.ntSearch tbody td {
    padding: 8px 4px;
    vertical-align: middle;
    color: #1a1a2e;
    border-right: 1px solid #d0d0d0;
}

.ntSearch tbody td:last-child {
    border-right: none;
}

.ntSearch tbody td:first-child {
    color: #888;
    font-size: 11px;
    text-align: center;
    width: 30px;
}

.ntSearch tbody td:nth-child(2) {
    font-weight: 600;
    color: #111;
}

.ntSearch tbody td:nth-child(5) {
    color: #b8860b;
    font-weight: 600;
}

/* Columna Salary */
.ntSearch tbody td:nth-child(6) {
    color: #2e7d60;
}

.ntSearch tbody td:nth-child(7) {
    color: #c0392b;
}

/* Link "Ver" */
.ntSearch tbody td a {
    color: #b8860b;
    text-decoration: none;
    font-weight: 600;
    padding: 2px 4px;
    border: 1px solid #f0c04066;
    border-radius: 4px;
    transition: all 0.2s;
}

.ntSearch tbody td a:hover {
    background: #f0c040;
    color: #1a1a2e;
}


.ntSearch tbody td a.popover {
    color: #b8860b;
    text-decoration: none;
    font-weight: 600;
    padding: 2px 4px;
    border: 1px solid #f0c04066;
    border-radius: 4px;
    transition: all 0.2s;
}
.ntSearch tbody td a.popover:hover {
    background: #f0c040;
    color: #1a1a2e;
}

.ntSearch tbody td a.directlink {
    color: #87847f;
    text-decoration: none;
    font-weight: 600;
    padding: 2px 4px;
    border: 1px solid #00000066;
    border-radius: 4px;
    transition: all 0.2s;
}
.ntSearch tbody td a.directlink:hover {
    background: grey;
    color: #1a1a2e;
}




.ntSearch tbody td:nth-child(3) {
    max-width: 120px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ntSearch tbody td:nth-child(4) {
    max-width: 80px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ntSearch tbody td:nth-child(2) {
 max-width: 120px;
    white-space: nowrap;
    vertical-align: middle;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ntSearch tbody td:nth-child(2) img {
    vertical-align: middle;
    margin-right: 4px;
}






 .stx-filter-bar{display:flex;align-items:flex-end;gap:10px;padding:8px 10px;background:#cccccc;border-bottom:2px solid ${GM_getValue("bg_native")};flex-wrap:wrap;border-radius:5px;}
  .stx-field{display:flex;flex-direction:column;gap:3px}
  .stx-field label{font-size:10px;font-weight:700;color:black;text-transform:uppercase;letter-spacing:.5px}
  .stx-field input[type=number]{width:3em;background:#f7f7ff;border:1px solid #444;color:#fff;padding:4px 7px;font-size:13px;border-radius:3px;outline:none}
  .stx-field input[type=number]:focus{border-color:#f0c040}
  .stx-field input[type=text]{width:5em;background:#f7f7ff;border:1px solid #444;color:black;padding:4px 7px;font-size:12px;border-radius:3px;outline:none}
  .stx-field input[type=text]:focus{border-color:black}
  .stx-range-wrap{display:flex;flex-direction:column;gap:3px}
  .stx-range-wrap label{font-size:10px;font-weight:700;color:black;text-transform:uppercase;letter-spacing:.5px}
  .stx-range-row{display:flex;align-items:center;gap:6px}
  .stx-range-row input[type=range]{width:6em;accent-color:${GM_getValue("bg_native")}}
  .stx-range-val{font-size:12px;color:black;min-width:14px;text-align:center}
  .stx-btn-nt{background:${GM_getValue("bg_native")};color:${GM_getValue("color_native")};border:none;padding:6px 16px;font-size:13px;font-weight:700;border-radius:3px;cursor:pointer;text-transform:uppercase;letter-spacing:.5px;align-self:flex-end;height:28px}
  .stx-btn-nt:hover{background:${GM_getValue("bg_native")}; filter: brightness(75%);}
  .stx-field select{width: 5em;background:#f7f7ff;border:1px solid #444;color:black;padding:4px 1px;font-size:11px;border-radius:3px;outline:none;cursor:pointer}
  .stx-field select:focus{border-color:#f0c040}


  .stx-range-dual{position:relative;width:7em;height:20px}
.stx-range-dual input[type=range]{position:absolute;width:100%;height:4px;background:transparent;pointer-events:none;appearance:none;-webkit-appearance:none;top:50%;transform:translateY(-50%)}
.stx-range-dual input[type=range]::-webkit-slider-thumb{pointer-events:all;width:16px;height:16px;border-radius:50%;background:${GM_getValue("bg_native")};border:2px solid #1a1a2e;cursor:pointer;appearance:none;-webkit-appearance:none}
.stx-range-dual::before{content:'';position:absolute;height:4px;background:#444;width:100%;top:50%;transform:translateY(-50%);border-radius:2px}
.stx-range-track{position:absolute;height:4px;background:${GM_getValue("bg_native")};top:50%;transform:translateY(-50%);pointer-events:none}


#mz-player-popup {
  position: fixed;
  top: 0;
  right: -420px; /* oculto fuera de pantalla */
  width: 400px;
  height: 100vh;
  background: #ffffff;
  border-left: 3px solid ${GM_getValue("bg_native")};
  box-shadow: -4px 0 24px rgba(0,0,0,0.5);
  z-index: 99999;
  overflow-y: auto;
  transition: right 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  font-family: 'Oswald', 'Source Sans 3', sans-serif;
  color: #e0e0e0;
}

#mz-player-popup.open {
  right: 0;
}

/* Botón cerrar */
#mz-player-popup .popup-close {
  position: sticky;
  top: 0;
  display: flex;
  justify-content: flex-end;
  background: #1e1e1e;
  padding: 10px 14px;
  border-bottom: 1px solid #333;
  z-index: 1;
}

#mz-player-popup .popup-close button {
  background: none;
  border: 1px solid #555;
  color: #aaa;
  cursor: pointer;
  font-size: 18px;
  width: 30px;
  height: 30px;
  border-radius: 4px;
  line-height: 1;
  transition: border-color 0.2s, color 0.2s;
}

#mz-player-popup .popup-close button:hover {
  border-color: #F5C800;
  color: #F5C800;
}

/* Header del jugador */
#mz-player-popup .popup-header {
  padding: 16px 18px 12px;
  border-bottom: 1px solid #2e2e2e;
}

#mz-player-popup .popup-header h2 {
  margin: 0 0 4px;
  font-size: 20px;
  color: #F5C800;
  letter-spacing: 0.5px;
}

#mz-player-popup .popup-header .popup-team {
  font-size: 13px;
  color: #aaa;
}


/* Secciones internas */
#mz-player-popup .popup-section {
  padding: 12px 18px;
}

#mz-player-popup .popup-section h3 {
  margin: 0 0 10px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  color: #F5C800;
}

/* Loading state */
#mz-player-popup .popup-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #555;
  font-size: 13px;
  gap: 10px;
}

/* Overlay opcional para cerrar clicando fuera */
#mz-popup-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.35);
  z-index: 99998;
}

#mz-popup-overlay.open {
  display: block;
}


#mz-toast-container {
  position: fixed;
  bottom: 16px;
  right: 16px;
  width: 300px;
  display: flex;
  flex-direction: column-reverse;
  gap: 8px;
  z-index: 99999;
  font-family: 'Oswald', 'Source Sans 3', Arial, sans-serif;
}

.mz-toast {
  background: #1e1e1e;
  border: 1px solid #2e2e2e;
  border-left: 3px solid #ef5350;
  border-radius: 6px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  position: relative;
  overflow: hidden;
  transform: translateX(120%);
  opacity: 0;
  transition: transform 0.3s cubic-bezier(0.4,0,0.2,1), opacity 0.3s;
  box-shadow: -4px 4px 16px rgba(0,0,0,0.5);
}

.mz-toast.visible  { transform: translateX(0); opacity: 1; }
.mz-toast.removing { transform: translateX(120%); opacity: 0; }

.toast-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2px;
}

.toast-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: #ef5350;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 5px;
}

.toast-label::before {
  font-size: 13px;
}

.toast-close {
  background: none;
  border: 1px solid #444;
  color: #888;
  cursor: pointer;
  font-size: 13px;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s, color 0.2s;
  flex-shrink: 0;
}

.toast-close:hover {
  border-color: #ef5350;
  color: #ef5350;
}

.toast-name {
  font-size: 15px;
  font-weight: 700;
  color: #ededed;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.toast-team-name {
  font-size: 12px;
  color: #c8b8b8;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}



.toast-id {
  font-size: 11px;
  color: #888;
}

.toast-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 2px;
  width: 100%;
  background: #ef5350;
  border-radius: 0 0 0 6px;
}

.toast-actions {
  margin-top: 6px;
}

.toast-btn-view {
  background: none;
  border: 1px solid #F5C800;
  color: #F5C800;
  font-family: 'Oswald', Arial, sans-serif;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 4px 10px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.toast-btn-view:hover {
  background: #F5C800;
  color: #111;
}

#mz-toast-close-all {
    font-weight: 700;
    display: block;
    width: 100%;
    margin-top: 0px;
    padding: 7px 0;
    background: #1e1e1e;
    color: #ef5350;
    border: 1px solid #444;
    border-radius: 6px;
    cursor: pointer;
    font-size: 15px;
    font-family: 'Source Sans 3', sans-serif;
    letter-spacing: 0.5px;
    transition: background 0.2s, color 0.2s;
}
#mz-toast-close-all:hover {
    background: #ef5350;
    color: #1e1e1e;
}


.mz-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.6);
  z-index: 999999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mz-modal-box {
  background: #e6e6e6;
  border: 1px solid #333;
  border-top: 3px solid ${GM_getValue("bg_native")};
  border-radius: 6px;
  min-width: 380px;
  max-width: 560px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.mz-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #333;
  font-family: 'Oswald', Arial, sans-serif;
  font-size: 14px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: ${GM_getValue("bg_native")};
}

.mz-modal-close {
  background: none;
  border: 1px solid #444;
  color: #888;
  cursor: pointer;
  font-size: 13px;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s, color 0.2s;
}

.mz-modal-close:hover {
  border-color: #F5C800;
  color: #F5C800;
}

.mz-modal-body {
  padding: 16px;
  overflow-y: auto;
}

.mz-excl-del {
  background: none;
  border: 1px solid #444;
  color: #ef5350;
  cursor: pointer;
  font-size: 13px;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s;
}

.mz-excl-del:hover {
  border-color: #ef5350;
}


.row-fade-in {
    animation: rowFadeIn 0.4s ease-in;
}

@keyframes rowFadeIn {
    0%   { background-color: #fff3b0; }
    100% { background-color: var(--row-final-bg, transparent); }
}



 #et-add-row {
            display: flex !important;
            gap: 8px !important;
            margin-bottom: 12px !important;
        }
        #et-input {
            flex: 1 !important;
            padding: 8px 10px !important;
            border: 1px solid #444 !important;
            border-radius: 4px !important;
            font-size: 13px !important;
            font-family: 'Source Sans 3', Arial, sans-serif !important;
            box-sizing: border-box !important;
            background: #fff !important;
            color: #222 !important;
        }
        #et-input:focus {
            outline: none !important;
            border-color: ${GM_getValue("bg_native")} !important;
        }

        #et-error {
            color: #ef5350 !important;
            font-size: 12px !important;
            margin: -4px 0 10px 2px !important;
            display: none;
        }
        #et-loading {
            color: #888 !important;
            font-size: 12px !important;
            margin: -4px 0 10px 2px !important;
            display: none;
        }
        table.ntSearch .et-col-num {
            width: 32px !important;
            color: #777 !important;
        }
        table.ntSearch .et-col-del {
            width: 32px !important;
            text-align: center !important;
        }
        #et-empty {
            padding: 20px !important;
            text-align: center !important;
            color: #888 !important;
            font-size: 13px !important;
        }

        .fade-out-player-excluded {
    transition: opacity 0.3s ease, transform 0.3s ease;
    opacity: 0;
    transform: translateX(20px);
}




  `)

    }
    function insertTaxCss() {
        let css
        if (GM_getValue("transfer_grid_2")) {


            css = `
    #profit-card {
        background: #d1d1d1;
        border: 1px solid #e0dfd8;
        border-radius: 10px;
        overflow: hidden;
        width: 99%;
        max-width: 480px;
        font-family: system-ui, sans-serif;
        font-size: 11px;
    }
    #profit-card .pc-grid {
        padding: 4px 10px;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px;
    }
    #profit-card .pc-metric {
        background: #f7f6f2;
        border-radius: 6px;
        padding: 3px 8px;
    }
    #profit-card .pc-metric-label {
        font-size: 9px;
        color: #336f93;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: .04em;
        margin-bottom: 1px;
    }
    #profit-card .pc-metric-value {
        font-size: 11px;
        font-weight: 700;
        color: #1a1a1a;
    }
    #profit-card .pc-divider {
        height: 1px;
        background: #e0dfd8;
        margin: 0 10px;
    }
    #profit-card .pc-breakdown {
        padding: 4px 10px 6px;
    }
    #profit-card .pc-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1px;
    }
    #profit-card .pc-row span:first-child { font-size: 11px; color: #0a0a0a; }
    #profit-card .pc-row span:last-child  { font-size: 11px; color: #1a1a1a; font-weight: 500; }
    #profit-card .pc-divider-sm { height: 1px; background: #e0dfd8; margin: 4px 0; }
    #profit-card .pc-total-row  { display: flex; justify-content: space-between; align-items: center; }
    #profit-card .pc-total-label { font-size: 12px; font-weight: 600; color: #1a1a1a; }
    #profit-card .pc-total-value { font-size: 14px; font-weight: 700; color: #1a1a1a; }
    #profit-card .pc-badge { font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 20px; }
    #profit-card .pc-badge-warning { background: #fef3c7; color: #92400e; }
    #profit-card .pc-badge-danger  { background: #fee2e2; color: #991b1b; }
    #profit-card .pc-badge-success { background: #d1fae5; color: #065f46; }
    #profit-card .pc-warning { color: #b45309 !important; }
    #profit-card .pc-danger  { color: #dc2626 !important; }
    #profit-card .pc-success { color: #059669 !important; }
`;
        } else {

            css = `
    #profit-card {
        background: #d1d1d1;
        border: 1px solid #ccc;
        border-radius: 8px;
        overflow: hidden;
        width: 99%;
        font-family: system-ui, sans-serif;
    }
    #profit-card .pc-grid {
        display: flex;
        gap: 3px;
        padding: 4px 6px;
    }
    #profit-card .pc-metric {
        background: #f7f6f2;
        border-radius: 5px;
        padding: 3px 7px;
        flex: 1;
        text-align: center;
    }
    #profit-card .pc-metric-label {
        font-size: 8px;
        color: #336f93;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: .03em;
        white-space: nowrap;
    }
    #profit-card .pc-metric-value {
        font-size: 11px;
        font-weight: 700;
        color: #1a1a1a;
        white-space: nowrap;
    }
    #profit-card .pc-divider {
        height: 1px;
        background: #ccc;
        margin: 0 6px;
    }
    #profit-card .pc-breakdown {
        padding: 3px 8px 5px;
    }
    #profit-card .pc-row {
        display: flex;
        justify-content: space-between;
        line-height: 1.4;
    }
    #profit-card .pc-row span:first-child { font-size: 10px; color: #0a0a0a; }
    #profit-card .pc-row span:last-child  { font-size: 10px; color: #1a1a1a; font-weight: 600; }
    #profit-card .pc-divider-sm { height: 1px; background: #ccc; margin: 3px 0; }
    #profit-card .pc-total-row  { display: flex; justify-content: space-between; align-items: center; }
    #profit-card .pc-total-label { font-size: 11px; font-weight: 700; color: #1a1a1a; }
    #profit-card .pc-total-value { font-size: 13px; font-weight: 700; }
    #profit-card .pc-warning { color: #b45309 !important; }
    #profit-card .pc-danger  { color: #dc2626 !important; }
    #profit-card .pc-success { color: #059669 !important; }
`;
        }
        let style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);

    }
})();
