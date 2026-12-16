package ru.ttravel.suppliers.transfer.generator;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.reference.CityDto;
import ru.ttravel.suppliers.ReferenceClient;
import ru.ttravel.suppliers.transfer.domain.TransferAvailability;
import ru.ttravel.suppliers.transfer.domain.TransferFare;
import ru.ttravel.suppliers.transfer.domain.TransferRoute;
import ru.ttravel.suppliers.transfer.repository.TransferAvailabilityRepository;
import ru.ttravel.suppliers.transfer.repository.TransferFareRepository;
import ru.ttravel.suppliers.transfer.repository.TransferRouteRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Fills the transfer simulator with test data on startup.
 * Runs only when the database has no routes yet. All prices are in kopecks.
 */
@Component
public class TransferDataGenerator implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(TransferDataGenerator.class);

    private record RouteTemplate(String from, String to, int distanceKm, int durationMin) {}

    private record VehicleTemplate(String code, int capacity, long baseKopecks, long perKmKopecks) {}

    private static final List<RouteTemplate> ROUTES = List.of(
            new RouteTemplate("Airport", "City centre", 28, 45),
            new RouteTemplate("City centre", "Airport", 28, 45),
            new RouteTemplate("Railway station", "City centre", 6, 20));

    private static final List<VehicleTemplate> VEHICLES = List.of(
            new VehicleTemplate("ECONOMY", 3, 50_000, 3_000),
            new VehicleTemplate("COMFORT", 3, 80_000, 4_500),
            new VehicleTemplate("MINIVAN", 6, 120_000, 6_000));

    private static final double SOLD_OUT_DAY_PROBABILITY = 0.03;

    private final TransferRouteRepository routes;
    private final TransferFareRepository fares;
    private final TransferAvailabilityRepository availability;
    private final ReferenceClient referenceClient;

    private final long seed;
    private final int daysAhead;

    public TransferDataGenerator(TransferRouteRepository routes,
                                 TransferFareRepository fares,
                                 TransferAvailabilityRepository availability,
                                 ReferenceClient referenceClient,
                                 @Value("${simulator.transfer.seed:67}") long seed,
                                 @Value("${simulator.transfer.days-ahead:90}") int daysAhead) {
        this.routes = routes;
        this.fares = fares;
        this.availability = availability;
        this.referenceClient = referenceClient;
        this.seed = seed;
        this.daysAhead = daysAhead;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (routes.count() > 0) {
            log.info("Transfer data already exists, generation skipped");
            return;
        }
        log.info("Transfer generation started: daysAhead={}, seed={}", daysAhead, seed);
        Random random = new Random(seed);
        LocalDate firstDay = LocalDate.now(ZoneOffset.UTC).plusDays(1);

        List<CityDto> cities = referenceClient.loadCities().stream()
                .sorted(Comparator.comparing(CityDto::id))
                .toList();

        for (CityDto city : cities) {
            for (RouteTemplate template : ROUTES) {
                generateRoute(city, template, random, firstDay);
            }
        }
        generateDemoRoute(cities, firstDay);
        log.info("Transfer generation finished: routes={}", routes.count());
    }

    private void generateRoute(CityDto city, RouteTemplate template, Random random, LocalDate firstDay) {
        int distance = (int) Math.round(template.distanceKm() * (0.8 + random.nextDouble() * 0.4));
        TransferRoute route = routes.save(new TransferRoute(
                city.id(), template.from(), template.to(), distance, template.durationMin()));

        for (VehicleTemplate vehicle : VEHICLES) {
            long price = roundToTenRubles(vehicle.baseKopecks() + vehicle.perKmKopecks() * distance);
            TransferFare fare = fares.save(new TransferFare(
                    route, vehicle.code(), vehicle.capacity(), price,
                    "https://picsum.photos/seed/transfer" + city.id() + vehicle.code() + "/400/300",
                    random.nextDouble() < 0.1 ? null : roundRating(3.5 + random.nextDouble() * 1.5),
                    random.nextInt(150)));

            List<TransferAvailability> days = new ArrayList<>(daysAhead);
            for (int day = 0; day < daysAhead; day++) {
                int free = random.nextDouble() < SOLD_OUT_DAY_PROBABILITY ? 0 : 1 + random.nextInt(6);
                days.add(new TransferAvailability(fare, firstDay.plusDays(day), free));
            }
            availability.saveAll(days);
        }
    }

    private double roundRating(double rating) {
        return Math.round(rating * 10.0) / 10.0;
    }

    /** A predictable fare for demos: exactly one vehicle on every date. The second booking gets OFFER_UNAVAILABLE. */
    private void generateDemoRoute(List<CityDto> cities, LocalDate firstDay) {
        CityDto sochi = cities.stream()
                .filter(c -> "AER".equals(c.code()))
                .findFirst().orElseThrow();
        TransferRoute route = routes.save(new TransferRoute(
                sochi.id(), "Demo airport", "Demo hotel", 10, 20));
        TransferFare fare = fares.save(new TransferFare(
                route, "LAST", 3, 100_000L,
                "https://picsum.photos/seed/transfer-last/400/300",
                4.2,
                42));

        List<TransferAvailability> days = new ArrayList<>(daysAhead);
        for (int day = 0; day < daysAhead; day++) {
            days.add(new TransferAvailability(fare, firstDay.plusDays(day), 1));
        }
        availability.saveAll(days);
    }

    private long roundToTenRubles(long kopecks) {
        long step = 1_000;
        return Math.round((double) kopecks / step) * step;
    }
}