package com.stayvibe.management;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import static com.stayvibe.management.PropertyManagementModels.*;

@RestController
@RequestMapping("/api/v1/vendor")
@PreAuthorize("hasRole('VENDOR')")
@RequiredArgsConstructor
public class VendorController {
    private final VendorPropertyService service;

    @GetMapping("/dashboard")
    public PortfolioMetricsService.PortfolioMetrics dashboard(Authentication caller) { return service.dashboard(caller); }

    @GetMapping("/hotels")
    public List<HotelView> list(Authentication caller) { return service.list(caller); }

    @GetMapping("/hotels/{hotelId}")
    public HotelView detail(@PathVariable long hotelId, Authentication caller) { return service.detail(hotelId, caller); }

    @PostMapping("/hotels")
    @ResponseStatus(HttpStatus.CREATED)
    public HotelView create(@Valid @RequestBody HotelInput request, Authentication caller) {
        return service.create(request, caller);
    }

    @PostMapping("/hotels/{hotelId}")
    public HotelView edit(@PathVariable long hotelId, @Valid @RequestBody HotelInput request, Authentication caller) {
        return service.edit(hotelId, request, caller);
    }

    @PostMapping("/hotels/{hotelId}/submit")
    public HotelView submit(@PathVariable long hotelId, Authentication caller) { return service.submit(hotelId, caller); }

    @GetMapping("/hotels/{hotelId}/inventory")
    public VendorPropertyService.Inventory inventory(@PathVariable long hotelId, Authentication caller) {
        return service.inventory(hotelId, caller);
    }

    @PostMapping("/hotels/{hotelId}/room-types")
    @ResponseStatus(HttpStatus.CREATED)
    public RoomTypeView createRoomType(@PathVariable long hotelId, @Valid @RequestBody RoomTypeInput form, Authentication caller) {
        return service.saveRoomType(hotelId, null, form, caller);
    }

    @PostMapping("/hotels/{hotelId}/room-types/{typeId}")
    public RoomTypeView editRoomType(@PathVariable long hotelId, @PathVariable long typeId,
                                     @Valid @RequestBody RoomTypeInput form, Authentication caller) {
        return service.saveRoomType(hotelId, typeId, form, caller);
    }

    @PostMapping("/hotels/{hotelId}/room-types/{typeId}/rooms")
    @ResponseStatus(HttpStatus.CREATED)
    public RoomView createRoom(@PathVariable long hotelId, @PathVariable long typeId,
                               @Valid @RequestBody RoomInput form, Authentication caller) {
        return service.saveRoom(hotelId, typeId, null, form, caller);
    }

    @PostMapping("/hotels/{hotelId}/room-types/{typeId}/rooms/{roomId}")
    public RoomView editRoom(@PathVariable long hotelId, @PathVariable long typeId, @PathVariable long roomId,
                             @Valid @RequestBody RoomInput form, Authentication caller) {
        return service.saveRoom(hotelId, typeId, roomId, form, caller);
    }

    @GetMapping("/staff")
    public List<UserView> staff(Authentication caller) { return service.staff(caller); }

    @PostMapping("/staff/{userId}/assignment")
    public UserView assign(@PathVariable long userId, @RequestParam long hotelId, Authentication caller) {
        return service.moveStaff(userId, hotelId, caller);
    }

    @PostMapping("/staff/{userId}/status")
    public UserView status(@PathVariable long userId, @RequestParam boolean enabled, Authentication caller) {
        return service.setStaffStatus(userId, enabled, caller);
    }
}
